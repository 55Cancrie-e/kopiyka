import { describe, expect, it } from 'vitest'
import { categoriesById, makeTransaction } from '@/test/fixtures'
import {
  applyFilters,
  DEFAULT_FILTERS,
  filtersToParams,
  paginate,
  parseFilters,
  type TransactionFilters,
} from './filters'

describe('parseFilters', () => {
  it('returns defaults for an empty query string', () => {
    expect(parseFilters(new URLSearchParams())).toEqual(DEFAULT_FILTERS)
  })

  it('ignores garbage values instead of failing', () => {
    const params = new URLSearchParams('type=foo&from=abc&to=2026-02-30&sort=random&page=-3')
    expect(parseFilters(params)).toEqual(DEFAULT_FILTERS)
  })

  it('swaps a reversed date range', () => {
    const filters = parseFilters(new URLSearchParams('from=2026-11-30&to=2026-11-01'))
    expect(filters.from).toBe('2026-11-01')
    expect(filters.to).toBe('2026-11-30')
  })

  it('round-trips through the URL', () => {
    const filters: TransactionFilters = {
      type: 'expense',
      categoryId: 'food',
      from: '2026-11-01',
      to: '2026-11-30',
      query: 'silpo',
      sort: 'amount-desc',
      page: 2,
    }
    expect(parseFilters(filtersToParams(filters))).toEqual(filters)
  })

  it('leaves defaults out of the URL', () => {
    expect(filtersToParams(DEFAULT_FILTERS).toString()).toBe('')
  })
})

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
