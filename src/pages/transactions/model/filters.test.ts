import { describe, expect, it } from 'vitest'
import { categoriesById, makeTransaction } from '@/test/fixtures'
import { applyFilters, DEFAULT_FILTERS, paginate, type TransactionFilters } from './filters'

describe('applyFilters', () => {
  const salary = makeTransaction({
    type: 'income',
    categoryId: 'salary',
    amount: 50_000_00,
    date: '2026-11-05',
  })
  const groceries = makeTransaction({ note: 'Silpo', amount: 800_00, date: '2026-11-12' })
  const coffee = makeTransaction({ categoryId: 'cafes', amount: 90_00, date: '2026-10-28' })
  const all = [salary, groceries, coffee]

  const run = (overrides: Partial<TransactionFilters>) =>
    applyFilters(all, { ...DEFAULT_FILTERS, ...overrides }, categoriesById)

  it('filters by type and category', () => {
    expect(run({ type: 'income' })).toEqual([salary])
    expect(run({ categoryId: 'cafes' })).toEqual([coffee])
  })

  it('ignores a category that no longer exists', () => {
    expect(run({ categoryId: 'deleted' })).toHaveLength(3)
  })

  it('ignores a category that does not match the type filter', () => {
    expect(run({ type: 'income', categoryId: 'food' })).toEqual([salary])
  })

  it('filters by an inclusive date range', () => {
    expect(run({ from: '2026-11-05', to: '2026-11-12' })).toEqual([groceries, salary])
  })

  it('searches notes and category names, case-insensitively', () => {
    expect(run({ query: 'SILPO' })).toEqual([groceries])
    expect(run({ query: 'café' })).toEqual([coffee])
  })

  it('sorts by amount', () => {
    expect(run({ sort: 'amount-asc' })).toEqual([coffee, groceries, salary])
  })
})

describe('paginate', () => {
  const items = Array.from({ length: 30 }, (_, i) => i)

  it('returns the requested page', () => {
    expect(paginate(items, 2, 25)).toEqual({ items: [25, 26, 27, 28, 29], page: 2, pageCount: 2 })
  })

  it('clamps a page that is out of range', () => {
    expect(paginate(items, 99, 25).page).toBe(2)
    expect(paginate([], 3, 25)).toEqual({ items: [], page: 1, pageCount: 1 })
  })
})
