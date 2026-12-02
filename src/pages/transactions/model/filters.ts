import type { Category } from '@/entities/category'
import type { Transaction } from '@/entities/transaction'
import { PAGE_SIZE, type SortOrder, type TransactionFilters } from '@contract/filters'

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

const comparators: Record<SortOrder, (a: Transaction, b: Transaction) => number> = {
  'date-desc': (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
  'date-asc': (a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt),
  'amount-desc': (a, b) => b.amount - a.amount,
  'amount-asc': (a, b) => a.amount - b.amount,
}

/** The transactions that pass every filter, in the chosen order. */
export function applyFilters(
  transactions: Transaction[],
  filters: TransactionFilters,
  categoriesById: Map<string, Category>,
): Transaction[] {
  const query = filters.query.toLowerCase()
  // A category from an old link may be gone, or may not match the type filter.
  // Ignore it instead of showing an empty list.
  const category = filters.categoryId ? categoriesById.get(filters.categoryId) : undefined
  const categoryId =
    category && (filters.type === 'all' || category.type === filters.type) ? category.id : null

  return transactions
    .filter((t) => filters.type === 'all' || t.type === filters.type)
    .filter((t) => !categoryId || t.categoryId === categoryId)
    .filter((t) => !filters.from || t.date >= filters.from)
    .filter((t) => !filters.to || t.date <= filters.to)
    .filter((t) => {
      if (!query) return true
      const categoryName = categoriesById.get(t.categoryId)?.name ?? ''
      return t.note.toLowerCase().includes(query) || categoryName.toLowerCase().includes(query)
    })
    .sort(comparators[filters.sort])
}

/** One page of `items`. An out-of-range page is clamped to the nearest real one. */
export function paginate<T>(items: T[], page: number, pageSize = PAGE_SIZE) {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize))
  const current = Math.min(Math.max(1, page), pageCount)
  const start = (current - 1) * pageSize
  return { items: items.slice(start, start + pageSize), page: current, pageCount }
}
