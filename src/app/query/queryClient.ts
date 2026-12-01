import { QueryClient } from '@tanstack/react-query'

/**
 * Data stays fresh for 30 seconds and is not refetched on window focus: everything lives in this
 * browser, so nothing changes behind the user's back.
 */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
      },
    },
  })
}
