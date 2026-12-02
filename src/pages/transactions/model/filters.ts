import type { TransactionFilters } from '@contract/filters'

export {
  DEFAULT_FILTERS,
  filtersToParams,
  PAGE_SIZE,
  parseFilters,
  SORT_OPTIONS,
  type SortOrder,
  type TransactionFilters,
} from '@contract/filters'

/** True when anything narrows the list; sort and page do not count. */
export function hasActiveFilters(filters: TransactionFilters): boolean {
  return Boolean(
    filters.type !== 'all' || filters.categoryId || filters.from || filters.to || filters.query,
  )
}
