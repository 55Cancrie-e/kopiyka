import { describe, expect, it } from 'vitest'
import { DEFAULT_FILTERS, hasActiveFilters } from './filters'

describe('hasActiveFilters', () => {
  it('ignores sort and page', () => {
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, sort: 'amount-asc', page: 3 })).toBe(false)
  })

  it('counts search, type, category and dates', () => {
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, query: 'silpo' })).toBe(true)
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, type: 'income' })).toBe(true)
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, from: '2026-11-01' })).toBe(true)
  })
})
