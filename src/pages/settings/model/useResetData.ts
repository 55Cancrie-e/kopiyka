import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/shared/api'

/** `demo` loads sample data, `empty` keeps only the default categories. */
export type ResetKind = 'demo' | 'empty'

/** Replaces all data, then refetches every query so each page shows the new data. */
export function useResetData({ onDone }: { onDone: (kind: ResetKind) => void }) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (kind: ResetKind) => apiClient.data.reset({ withDemo: kind === 'demo' }),
    onSuccess: async (_, kind) => {
      await queryClient.invalidateQueries()
      onDone(kind)
    },
  })
}
