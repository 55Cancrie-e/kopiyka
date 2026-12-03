import { describe, expect, it } from 'vitest'
import { defaultCategories, generateDemoData } from './seed'

const today = new Date(2026, 10, 20)

describe('generateDemoData', () => {
  it('is deterministic for the same day', () => {
    expect(generateDemoData(today)).toEqual(generateDemoData(today))
  })

  it('never creates transactions in the future', () => {
    const { transactions } = generateDemoData(today)
    expect(transactions.length).toBeGreaterThan(100)
    expect(transactions.every((t) => t.date <= '2026-11-20')).toBe(true)
  })

  it('links every transaction to a category of the same type', () => {
    const { categories, transactions } = generateDemoData(today)
    const byId = new Map(categories.map((c) => [c.id, c]))

    for (const transaction of transactions) {
      expect(byId.get(transaction.categoryId)?.type).toBe(transaction.type)
      expect(Number.isInteger(transaction.amount)).toBe(true)
      expect(transaction.amount).toBeGreaterThan(0)
    }
  })
})

describe('demo data in Ukrainian', () => {
  it('differs from English only in category names and notes', () => {
    const en = generateDemoData(today, 'en')
    const uk = generateDemoData(today, 'uk')
    const withoutText = ({ note: _note, ...rest }: { note: string }) => rest

    expect(uk.transactions.map(withoutText)).toEqual(en.transactions.map(withoutText))
    expect(uk.categories.map(({ name: _name, ...rest }) => rest)).toEqual(
      en.categories.map(({ name: _name, ...rest }) => rest),
    )
    expect(uk.transactions.some((t, i) => t.note !== en.transactions[i]!.note)).toBe(true)
  })

  it('names the default categories in Ukrainian', () => {
    expect(defaultCategories('uk').map((c) => c.name)).toEqual([
      'Зарплата',
      'Фриланс',
      'Подарунки',
      'Оренда',
      'Продукти',
      'Кафе',
      'Транспорт',
      'Комунальні',
      'Розваги',
      'Здоров’я',
      'Покупки',
    ])
  })

  it('stays English by default', () => {
    expect(generateDemoData(today)).toEqual(generateDemoData(today, 'en'))
  })
})
