import { describe, expect, it } from 'vitest'
import { generateDemoData } from './seed'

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
