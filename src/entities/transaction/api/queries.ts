import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient, type Transaction, type TransactionInput } from '@/shared/api'

/** Query keys for transactions. Invalidate `transactionKeys.all` after any change. */
export const transactionKeys = {
  all: ['transactions'] as const,
}

/** Every transaction, newest first (up to 10,000). Pages still filter these themselves. */
export function useTransactions() {
  return useQuery({ queryKey: transactionKeys.all, queryFn: () => apiClient.transactions.export() })
}

/** Creates a transaction, or updates it when `id` is given. */
export function useSaveTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: TransactionInput }) =>
      id ? apiClient.transactions.update(id, input) : apiClient.transactions.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
  })
}

/** Removes the row from the cache straight away and puts it back if the request fails. */
export function useDeleteTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiClient.transactions.remove(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: transactionKeys.all })
      const previous = queryClient.getQueryData<Transaction[]>(transactionKeys.all)
      queryClient.setQueryData<Transaction[]>(transactionKeys.all, (current) =>
        current?.filter((transaction) => transaction.id !== id),
      )
      return { previous }
    },
    onError: (_error, _id, context) => {
      if (context?.previous) queryClient.setQueryData(transactionKeys.all, context.previous)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
  })
}

/** Adds many transactions at once, e.g. from a CSV file; resolves to how many were added. */
export function useImportTransactions() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (inputs: TransactionInput[]) => apiClient.transactions.importMany(inputs),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
  })
}
