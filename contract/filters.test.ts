import { describe, expect, it } from 'vitest'
import { DEFAULT_FILTERS, filtersToParams, parseFilters, type TransactionFilters } from './filters'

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
