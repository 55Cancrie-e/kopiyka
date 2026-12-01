import type { Category } from '@/entities/category'
import type { Transaction, TransactionType } from '@/entities/transaction'
import { isValidIsoDate } from '@/shared/lib/dates'

export const SORT_OPTIONS = {
  'date-desc': 'Newest first',
  'date-asc': 'Oldest first',
  'amount-desc': 'Largest first',
  'amount-asc': 'Smallest first',
} as const

export type SortOrder = keyof typeof SORT_OPTIONS

export const PAGE_SIZE = 25
const MAX_QUERY_LENGTH = 100

export interface TransactionFilters {
  type: TransactionType | 'all'
  categoryId: string | null
  from: string | null
  to: string | null
  query: string
  sort: SortOrder
  page: number
}

export const DEFAULT_FILTERS: TransactionFilters = {
  type: 'all',
  categoryId: null,
  from: null,
  to: null,
  query: '',
  sort: 'date-desc',
  page: 1,
}

const isSortOrder = (value: string | null): value is SortOrder =>
  value !== null && Object.hasOwn(SORT_OPTIONS, value)

/** Reads filters from the URL. Anything unrecognised falls back to the default. */
export function parseFilters(params: URLSearchParams): TransactionFilters {
  const type = params.get('type')
  const sort = params.get('sort')
  const page = Number(params.get('page'))
  let from = params.get('from')
  let to = params.get('to')

  from = from && isValidIsoDate(from) ? from : null
  to = to && isValidIsoDate(to) ? to : null
  if (from && to && from > to) [from, to] = [to, from]

  return {
    type: type === 'income' || type === 'expense' ? type : 'all',
    categoryId: params.get('category') || null,
    from,
    to,
    query: (params.get('q') ?? '').trim().slice(0, MAX_QUERY_LENGTH),
    sort: isSortOrder(sort) ? sort : DEFAULT_FILTERS.sort,
    page: Number.isInteger(page) && page >= 1 ? page : 1,
  }
}

/** Writes filters back to the URL, leaving out defaults to keep links short. */
export function filtersToParams(filters: TransactionFilters): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.type !== 'all') params.set('type', filters.type)
  if (filters.categoryId) params.set('category', filters.categoryId)
  if (filters.from) params.set('from', filters.from)
  if (filters.to) params.set('to', filters.to)
  if (filters.query) params.set('q', filters.query)
  if (filters.sort !== DEFAULT_FILTERS.sort) params.set('sort', filters.sort)
  if (filters.page > 1) params.set('page', String(filters.page))
  return params
}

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
