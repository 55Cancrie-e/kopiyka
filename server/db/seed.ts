import { randomUUID } from 'node:crypto'
import { daysInMonth, shiftMonth, toIsoDate, toMonthKey } from '@contract/dates'
import type { Category, Transaction, TransactionType } from '@contract/domain'
import type { Language } from '@contract/languages'
import type { Db } from './client'
import { categories as categoriesTable, transactions as transactionsTable } from './schema'

// Category names by id, in each language the app is written in.
const NAMES: Record<Language, Record<string, string>> = {
  en: {
    salary: 'Salary',
    freelance: 'Freelance',
    gifts: 'Gifts',
    rent: 'Rent',
    groceries: 'Groceries',
    cafes: 'Cafés',
    transport: 'Transport',
    utilities: 'Utilities',
    fun: 'Entertainment',
    health: 'Health',
    shopping: 'Shopping',
  },
  uk: {
    salary: 'Зарплата',
    freelance: 'Фриланс',
    gifts: 'Подарунки',
    rent: 'Оренда',
    groceries: 'Продукти',
    cafes: 'Кафе',
    transport: 'Транспорт',
    utilities: 'Комунальні',
    fun: 'Розваги',
    health: 'Здоров’я',
    shopping: 'Покупки',
  },
}

/** The categories every new workspace starts with, named in `language`. */
export function defaultCategories(language: Language = 'en'): Category[] {
  const category = (
    id: string,
    type: TransactionType,
    color: string,
    budget: number | null = null,
  ): Category => ({ id: `cat-${id}`, name: NAMES[language][id]!, type, color, budget })

  return [
    category('salary', 'income', '#2f7d5b'),
    category('freelance', 'income', '#3f8f9c'),
    category('gifts', 'income', '#8a9a3b'),
    category('rent', 'expense', '#5468b8', 1_500_000),
    category('groceries', 'expense', '#d08a2c', 900_000),
    category('cafes', 'expense', '#c4573f', 300_000),
    category('transport', 'expense', '#2f8fc0', 150_000),
    category('utilities', 'expense', '#7d68b3', 350_000),
    category('fun', 'expense', '#c24d86', 250_000),
    category('health', 'expense', '#3aa17e'),
    category('shopping', 'expense', '#9c7443'),
  ]
}

/** Small deterministic PRNG so the demo looks the same on every machine. */
function mulberry32(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Notes by category id. Both languages have lists of the same length, so the random picks and
// therefore the amounts and dates are the same whichever language the demo is in.
const NOTES: Record<Language, Record<string, string[]>> = {
  en: {
    groceries: ['Silpo', 'ATB', 'Novus', 'Farmers market', 'Bakery'],
    cafes: ['Coffee', 'Lunch with team', 'Breakfast', 'Pizza night', 'Bubble tea'],
    transport: ['Metro', 'Bolt', 'Uber', 'Bus', 'Train ticket'],
    fun: ['Cinema', 'Concert', 'Board game café', 'Streaming subscription', 'Bowling'],
    health: ['Pharmacy', 'Dentist', 'Gym pass', 'Vitamins'],
    shopping: ['Sneakers', 'Books', 'Headphones', 'Home stuff', 'Jacket'],
    utilities: ['Electricity & water', 'Internet', 'Mobile plan'],
  },
  uk: {
    groceries: ['Сільпо', 'АТБ', 'Novus', 'Ринок', 'Пекарня'],
    cafes: ['Кава', 'Обід з командою', 'Сніданок', 'Піца з друзями', 'Бабл-ті'],
    transport: ['Метро', 'Bolt', 'Uber', 'Автобус', 'Квиток на потяг'],
    fun: ['Кіно', 'Концерт', 'Антикафе з настолками', 'Підписка на стрімінг', 'Боулінг'],
    health: ['Аптека', 'Стоматолог', 'Абонемент у спортзал', 'Вітаміни'],
    shopping: ['Кросівки', 'Книжки', 'Навушники', 'Для дому', 'Куртка'],
    utilities: ['Світло й вода', 'Інтернет', 'Мобільний зв’язок'],
  },
}

interface Rule {
  categoryId: string
  type: TransactionType
  /** Expected number of transactions per month. */
  perMonth: number
  /** Range in major units. */
  min: number
  max: number
  /** Fixed day of month, if the payment is regular. */
  day?: number
  withCents?: boolean
}

const RULES: Rule[] = [
  { categoryId: 'salary', type: 'income', perMonth: 1, day: 1, min: 52_000, max: 52_000 },
  { categoryId: 'freelance', type: 'income', perMonth: 0.6, min: 6_000, max: 15_000 },
  { categoryId: 'gifts', type: 'income', perMonth: 0.2, min: 500, max: 2_000 },
  { categoryId: 'rent', type: 'expense', perMonth: 1, day: 3, min: 15_000, max: 15_000 },
  { categoryId: 'utilities', type: 'expense', perMonth: 1, day: 12, min: 2_200, max: 3_400 },
  {
    categoryId: 'groceries',
    type: 'expense',
    perMonth: 10,
    min: 250,
    max: 1_400,
    withCents: true,
  },
  { categoryId: 'cafes', type: 'expense', perMonth: 8, min: 90, max: 480 },
  { categoryId: 'transport', type: 'expense', perMonth: 9, min: 8, max: 260 },
  { categoryId: 'fun', type: 'expense', perMonth: 3, min: 200, max: 900 },
  { categoryId: 'health', type: 'expense', perMonth: 0.8, min: 300, max: 1_800 },
  { categoryId: 'shopping', type: 'expense', perMonth: 1.6, min: 500, max: 3_500 },
]

const MONTHS_OF_HISTORY = 8

/**
 * Generates eight months of believable transactions ending at `today`, with names and notes in
 * `language`. The numbers only depend on `today`, which keeps tests and screenshots stable.
 */
export function generateDemoData(
  today: Date,
  language: Language = 'en',
): {
  categories: Category[]
  transactions: Transaction[]
} {
  const random = mulberry32(today.getFullYear() * 10_000 + today.getMonth() * 100)
  const between = (min: number, max: number) => min + random() * (max - min)
  const pick = <T>(items: T[]) => items[Math.floor(random() * items.length)]!

  const todayIso = toIsoDate(today)
  const thisMonth = toMonthKey(todayIso)
  const transactions: Transaction[] = []
  let counter = 0

  for (let offset = MONTHS_OF_HISTORY - 1; offset >= 0; offset--) {
    const month = shiftMonth(thisMonth, -offset)
    const lastDay = daysInMonth(month)

    for (const rule of RULES) {
      const whole = Math.floor(rule.perMonth)
      const count = whole + (random() < rule.perMonth - whole ? 1 : 0)

      for (let i = 0; i < count; i++) {
        const day = rule.day ?? 1 + Math.floor(random() * lastDay)
        const date = `${month}-${String(day).padStart(2, '0')}`
        if (date > todayIso) continue

        const major = between(rule.min, rule.max)
        const amount = rule.withCents ? Math.round(major * 100) : Math.round(major) * 100

        counter += 1
        transactions.push({
          id: `demo-${counter}`,
          type: rule.type,
          amount,
          categoryId: `cat-${rule.categoryId}`,
          date,
          note: NOTES[language][rule.categoryId] ? pick(NOTES[language][rule.categoryId]!) : '',
          createdAt: `${date}T12:00:00.000Z`,
        })
      }
    }
  }

  return { categories: defaultCategories(language), transactions }
}

type Writer = Pick<Db, 'insert'>

/**
 * Writes the default categories, and with `withDemo` the demo transactions for `today`, into a
 * user's workspace, in `language` (English if not given). Ids become uuids; links between transactions and categories are kept.
 * Pass a transaction (`tx`) as `db` to make it all-or-nothing with the caller's other writes.
 */
export async function seedWorkspace(
  db: Writer,
  userId: string,
  { today, withDemo, language = 'en' }: { today: Date; withDemo: boolean; language?: Language },
): Promise<void> {
  const demo = generateDemoData(today, language)
  const ids = new Map(demo.categories.map((category) => [category.id, randomUUID()]))

  await db.insert(categoriesTable).values(
    demo.categories.map((category) => ({
      id: ids.get(category.id)!,
      userId,
      name: category.name,
      nameKey: category.name.toLowerCase(),
      type: category.type,
      color: category.color,
      budget: category.budget,
    })),
  )
  if (!withDemo || demo.transactions.length === 0) return

  await db.insert(transactionsTable).values(
    demo.transactions.map((transaction) => ({
      userId,
      type: transaction.type,
      amount: transaction.amount,
      categoryId: ids.get(transaction.categoryId)!,
      date: transaction.date,
      note: transaction.note,
      noteKey: transaction.note.toLowerCase(),
      createdAt: new Date(transaction.createdAt),
    })),
  )
}
