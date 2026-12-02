import type { MonthSummary, MonthTotals, TransactionPage } from '@contract/api'
import { todayIso } from '@contract/dates'
import type {
  Category,
  CategoryInput,
  CategoryWithUsage,
  Transaction,
  TransactionInput,
} from '@contract/domain'
import { DEFAULT_FILTERS, filtersToParams, type TransactionFilters } from '@contract/filters'
import { request, startSession } from './http'

/**
 * The only way the app reaches its data: typed calls to the API under `/api`. Entity hooks and
 * pages use these methods and never build URLs or parse responses themselves.
 */
export const apiClient = {
  session: {
    /** Starts a guest workspace, or resumes the one this browser already has. */
    ensure: startSession,
  },
  transactions: {
    /** One page of transactions matching the filters, with totals over all matches. */
    list: (filters: TransactionFilters = DEFAULT_FILTERS) =>
      request<TransactionPage>('GET', '/transactions', { query: filtersToParams(filters) }),
    /** Every transaction matching the filters (up to 10,000), for CSV export. */
    export: (filters: TransactionFilters = DEFAULT_FILTERS) =>
      request<Transaction[]>('GET', '/transactions/export', {
        query: filtersToParams({ ...filters, page: 1 }),
      }),
    create: (input: TransactionInput) =>
      request<Transaction>('POST', '/transactions', { body: input }),
    update: (id: string, input: TransactionInput) =>
      request<Transaction>('PUT', `/transactions/${encodeURIComponent(id)}`, { body: input }),
    remove: (id: string) => request<void>('DELETE', `/transactions/${encodeURIComponent(id)}`),
    /** Adds many transactions at once; all of them or none. */
    importMany: (inputs: TransactionInput[]) =>
      request<{ imported: number }>('POST', '/transactions/import', { body: inputs }),
  },
  categories: {
    list: () => request<CategoryWithUsage[]>('GET', '/categories'),
    create: (input: CategoryInput) => request<Category>('POST', '/categories', { body: input }),
    update: (id: string, input: CategoryInput) =>
      request<Category>('PUT', `/categories/${encodeURIComponent(id)}`, { body: input }),
    remove: (id: string) => request<void>('DELETE', `/categories/${encodeURIComponent(id)}`),
  },
  stats: {
    month: (month: string) => request<MonthSummary>('GET', '/stats/month', { query: { month } }),
    trend: (end: string, count = 6) =>
      request<MonthTotals[]>('GET', '/stats/trend', { query: { end, count: String(count) } }),
  },
  data: {
    /** Replaces all data with fresh demo data, or with the default categories and nothing else. */
    reset: ({ withDemo }: { withDemo: boolean }) =>
      request<void>('POST', '/data/reset', { body: { withDemo, today: todayIso() } }),
  },
}
