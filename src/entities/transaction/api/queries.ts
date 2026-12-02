import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'
import type { TransactionPage } from '@contract/api'
import type { TransactionFilters } from '@contract/filters'
import { ApiError, apiClient, type TransactionInput } from '@/shared/api'

/** Query keys for transactions. Invalidate `transactionKeys.all` after any change. */
export const transactionKeys = {
  all: ['transactions'] as const,
  lists: ['transactions', 'list'] as const,
  list: (filters: TransactionFilters) => ['transactions', 'list', filters] as const,
}

/** Query keys for month statistics, which change with every transaction. */
export const statsKeys = {
  all: ['stats'] as const,
  month: (month: string) => ['stats', 'month', month] as const,
  trend: (month: string, count: number) => ['stats', 'trend', month, count] as const,
}

/** Transactions, budgets and category counts all depend on the transactions. */
function refreshAfterChange(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
    queryClient.invalidateQueries({ queryKey: statsKeys.all }),
    queryClient.invalidateQueries({ queryKey: ['categories'] }),
  ])
}

/**
 * One page of transactions for the filters, with totals over every match. The previous page
 * stays on screen while the next one loads, so paging and typing in search do not flash.
 */
export function useTransactions(filters: TransactionFilters) {
  return useQuery({
    queryKey: transactionKeys.list(filters),
    queryFn: () => apiClient.transactions.list(filters),
    placeholderData: keepPreviousData,
  })
}

/**
 * Totals, spending by category and day, and budget progress for one month (`YYYY-MM`). The
 * previous month stays on screen while the next one loads.
 */
export function useMonthSummary(month: string) {
  return useQuery({
    queryKey: statsKeys.month(month),
    queryFn: () => apiClient.stats.month(month),
    placeholderData: keepPreviousData,
  })
}

/** Income and expenses for the `count` months ending with `month`, oldest first. */
export function useMonthlyTrend(month: string, count = 6) {
  return useQuery({
    queryKey: statsKeys.trend(month, count),
    queryFn: () => apiClient.stats.trend(month, count),
    placeholderData: keepPreviousData,
  })
}

/** Creates a transaction, or updates it when `id` is given. */
export function useSaveTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: TransactionInput }) =>
      id ? apiClient.transactions.update(id, input) : apiClient.transactions.create(input),
    onSuccess: () => refreshAfterChange(queryClient),
  })
}

/**
 * Removes the row from every cached list straight away and puts the lists back if the request
 * fails. Totals catch up when the lists refetch afterwards.
 */
export function useDeleteTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiClient.transactions.remove(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: transactionKeys.lists })
      const previous = queryClient.getQueriesData<TransactionPage>({
        queryKey: transactionKeys.lists,
      })
      queryClient.setQueriesData<TransactionPage>({ queryKey: transactionKeys.lists }, (page) => {
        if (!page?.items.some((transaction) => transaction.id === id)) return page
        return {
          ...page,
          items: page.items.filter((transaction) => transaction.id !== id),
          total: page.total - 1,
        }
      })
      return { previous }
    },
    onError: (error, _id, context) => {
      // After an ended session the cache was reset for the new user; the old pages must not return.
      if (error instanceof ApiError && error.code === 'no_session') return
      for (const [key, page] of context?.previous ?? []) queryClient.setQueryData(key, page)
    },
    onSettled: () => refreshAfterChange(queryClient),
  })
}

/** Adds many transactions at once, e.g. from a CSV file; resolves to how many were added. */
export function useImportTransactions() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (inputs: TransactionInput[]) => apiClient.transactions.importMany(inputs),
    onSuccess: () => refreshAfterChange(queryClient),
  })
}
