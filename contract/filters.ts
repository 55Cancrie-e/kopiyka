import type { TransactionType } from './domain'
import { isValidIsoDate } from './dates'

/** Sort orders the transactions list offers, with their labels. */
export const SORT_OPTIONS = {
  'date-desc': 'Newest first',
  'date-asc': 'Oldest first',
  'amount-desc': 'Largest first',
  'amount-asc': 'Smallest first',
} as const

export type SortOrder = keyof typeof SORT_OPTIONS

/** Transactions per page, the same in the app and the API. */
export const PAGE_SIZE = 25
const MAX_QUERY_LENGTH = 100

/** What the transactions list is narrowed and ordered by. Lives in the page URL and the API query. */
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
