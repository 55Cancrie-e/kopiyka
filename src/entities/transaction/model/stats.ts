import type { Category } from '@/entities/category/@x/transaction'
import type { Transaction } from './types'
import { daysInMonth, shiftMonth, toMonthKey } from '@/shared/lib/dates'

const UNCATEGORIZED = { name: 'Uncategorized', color: '#8a9696' }

/** One category's share of the month's expenses. */
export interface CategorySpending {
  categoryId: string
  name: string
  color: string
  amount: number
  /** Share of the month's expenses, 0..1. */
  share: number
}

/** Spending against the limit of one expense category. */
export interface BudgetProgress {
  categoryId: string
  name: string
  color: string
  spent: number
  limit: number
  /** spent / limit. Can go above 1 when the budget is overspent. */
  ratio: number
}

/** Everything `summarizeMonth` works out for one month. Amounts are in minor units. */
export interface MonthSummary {
  income: number
  expense: number
  balance: number
  transactionCount: number
  byCategory: CategorySpending[]
  /** Expenses for every day of the month, day 1 first. */
  daily: { day: number; amount: number }[]
  budgets: BudgetProgress[]
}

/**
 * Everything the dashboard and budgets show for one month: totals, spending by category,
 * spending per day and progress against each budget. `month` is `YYYY-MM`.
 */
export function summarizeMonth(
  transactions: Transaction[],
  categories: Category[],
  month: string,
): MonthSummary {
  const inMonth = transactions.filter((t) => toMonthKey(t.date) === month)
  const categoriesById = new Map(categories.map((c) => [c.id, c]))

  let income = 0
  let expense = 0
  const spentByCategory = new Map<string, number>()
  const daily = Array.from({ length: daysInMonth(month) }, (_, i) => ({ day: i + 1, amount: 0 }))

  for (const t of inMonth) {
    if (t.type === 'income') {
      income += t.amount
      continue
    }
    expense += t.amount
    spentByCategory.set(t.categoryId, (spentByCategory.get(t.categoryId) ?? 0) + t.amount)
    const day = daily[Number(t.date.slice(8, 10)) - 1]
    if (day) day.amount += t.amount
  }

  const byCategory = [...spentByCategory]
    .map(([categoryId, amount]) => {
      const category = categoriesById.get(categoryId) ?? UNCATEGORIZED
      return {
        categoryId,
        name: category.name,
        color: category.color,
        amount,
        share: expense > 0 ? amount / expense : 0,
      }
    })
    .sort((a, b) => b.amount - a.amount)

  const budgets = categories
    .filter((c) => c.type === 'expense' && c.budget !== null && c.budget > 0)
    .map((c) => {
      const spent = spentByCategory.get(c.id) ?? 0
      const limit = c.budget!
      return { categoryId: c.id, name: c.name, color: c.color, spent, limit, ratio: spent / limit }
    })
    .sort((a, b) => b.ratio - a.ratio)

  return {
    income,
    expense,
    balance: income - expense,
    transactionCount: inMonth.length,
    byCategory,
    daily,
    budgets,
  }
}

/** Income and expenses of one month, for the trend chart. */
export interface MonthTotals {
  month: string
  income: number
  expense: number
}

/** Income and expenses for `count` months ending with `endMonth`, oldest first. */
export function monthlyTotals(
  transactions: Transaction[],
  endMonth: string,
  count = 6,
): MonthTotals[] {
  const totals = Array.from({ length: count }, (_, i) => ({
    month: shiftMonth(endMonth, i - count + 1),
    income: 0,
    expense: 0,
  }))
  const byMonth = new Map(totals.map((entry) => [entry.month, entry]))

  for (const t of transactions) {
    const entry = byMonth.get(toMonthKey(t.date))
    if (entry) entry[t.type] += t.amount
  }
  return totals
}
