import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { apiClient, type Category, type CategoryInput } from '@/shared/api'

/** Query keys for categories. Invalidate `categoryKeys.all` after any change. */
export const categoryKeys = {
  all: ['categories'] as const,
}

/** All categories, expense first, then by name. */
export function useCategories() {
  return useQuery({ queryKey: categoryKeys.all, queryFn: apiClient.categories.list })
}

/** Categories by id. Handy for looking up names and colours while rendering lists. */
export function useCategoryMap(): Map<string, Category> {
  const { data } = useCategories()
  return useMemo(() => new Map((data ?? []).map((category) => [category.id, category])), [data])
}

/** Creates a category, or updates it when `id` is given. */
export function useSaveCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: CategoryInput }) =>
      id ? apiClient.categories.update(id, input) : apiClient.categories.create(input),
    // Month statistics carry category names, colours and limits, so they refresh too.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
        queryClient.invalidateQueries({ queryKey: ['stats'] }),
      ]),
  })
}

/**
 * Deletes a category. Fails with an `ApiError` (`category_in_use`) while transactions still use it;
 * its message is ready to show.
 */
export function useDeleteCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiClient.categories.remove(id),
    // Month statistics carry category names, colours and limits, so they refresh too.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
        queryClient.invalidateQueries({ queryKey: ['stats'] }),
      ]),
  })
}
