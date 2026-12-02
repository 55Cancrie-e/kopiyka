import { describe, expect, it } from 'vitest'
import { categories, makeTransaction } from '../test/fixtures'
import { monthlyTotals, summarizeMonth } from './stats'

const transactions = [
  makeTransaction({ type: 'income', categoryId: 'salary', amount: 1000_00, date: '2026-11-05' }),
  makeTransaction({ categoryId: 'food', amount: 300_00, date: '2026-11-05' }),
  makeTransaction({ categoryId: 'food', amount: 300_00, date: '2026-11-20' }),
  makeTransaction({ categoryId: 'cafes', amount: 100_00, date: '2026-11-30' }),
  makeTransaction({ categoryId: 'cafes', amount: 999_00, date: '2026-10-31' }),
]

describe('summarizeMonth', () => {
  const summary = summarizeMonth(transactions, categories, '2026-11')

  it('totals income, expenses and balance for the month only', () => {
    expect(summary.month).toBe('2026-11')
    expect(summary.income).toBe(1000_00)
    expect(summary.expense).toBe(700_00)
    expect(summary.balance).toBe(300_00)
    expect(summary.transactionCount).toBe(4)
  })

  it('ranks spending by category with shares', () => {
    expect(summary.byCategory.map((c) => [c.name, c.amount])).toEqual([
      ['Groceries', 600_00],
      ['Cafés', 100_00],
    ])
    expect(summary.byCategory[0]?.share).toBeCloseTo(6 / 7)
  })

  it('has an entry for every day of the month', () => {
    expect(summary.daily).toHaveLength(30)
    expect(summary.daily[4]).toEqual({ day: 5, amount: 300_00 })
    expect(summary.daily[29]).toEqual({ day: 30, amount: 100_00 })
  })

  it('reports budgets, most used first, skipping categories without a limit', () => {
    expect(summary.budgets.map((b) => [b.name, b.ratio])).toEqual([
      ['Groceries', 1.2],
      ['Cafés', 0.5],
    ])
  })

  it('handles an empty month without NaN', () => {
    const empty = summarizeMonth(transactions, categories, '2026-01')
    expect(empty.balance).toBe(0)
    expect(empty.byCategory).toEqual([])
    expect(empty.budgets.every((b) => b.ratio === 0)).toBe(true)
  })

  it('treats a zero budget as no budget', () => {
    const withZero = categories.map((c) => (c.id === 'food' ? { ...c, budget: 0 } : c))
    const result = summarizeMonth(transactions, withZero, '2026-11')
    expect(result.budgets.map((b) => b.name)).toEqual(['Cafés'])
  })
})

describe('monthlyTotals', () => {
  it('returns consecutive months, oldest first, including empty ones', () => {
    expect(monthlyTotals(transactions, '2026-11', 3)).toEqual([
      { month: '2026-09', income: 0, expense: 0 },
      { month: '2026-10', income: 0, expense: 999_00 },
      { month: '2026-11', income: 1000_00, expense: 700_00 },
    ])
  })
})
