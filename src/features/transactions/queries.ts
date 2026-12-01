import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { transactionsApi } from '@/api/transactions'
import type { Transaction, TransactionInput } from '@/api/types'

export const transactionKeys = {
  all: ['transactions'] as const,
}

export function useTransactions() {
  return useQuery({ queryKey: transactionKeys.all, queryFn: transactionsApi.list })
}

export function useSaveTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: TransactionInput }) =>
      id ? transactionsApi.update(id, input) : transactionsApi.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
  })
}

/** Removes the row from the cache straight away and puts it back if the request fails. */
export function useDeleteTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => transactionsApi.remove(id),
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

export function useImportTransactions() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (inputs: TransactionInput[]) => transactionsApi.importMany(inputs),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
  })
}
