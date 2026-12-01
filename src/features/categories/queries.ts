import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { apiClient, type Category, type CategoryInput } from '@/shared/api'

export const categoryKeys = {
  all: ['categories'] as const,
}

export function useCategories() {
  return useQuery({ queryKey: categoryKeys.all, queryFn: apiClient.categories.list })
}

/** Categories by id. Handy for looking up names and colours while rendering lists. */
export function useCategoryMap(): Map<string, Category> {
  const { data } = useCategories()
  return useMemo(() => new Map((data ?? []).map((category) => [category.id, category])), [data])
}

export function useSaveCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: CategoryInput }) =>
      id ? apiClient.categories.update(id, input) : apiClient.categories.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
  })
}

export function useDeleteCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiClient.categories.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
  })
}
