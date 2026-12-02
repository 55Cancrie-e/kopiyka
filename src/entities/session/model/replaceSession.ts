import { type QueryClient, useQueryClient } from '@tanstack/react-query'
import type { Session } from '@/shared/api'
import { sessionKeys } from '../api/queries'

/**
 * Switches the app to another user: stores the new session and resets every other query, so no
 * data loaded for the previous user shows, even for a moment.
 */
export async function replaceSession(queryClient: QueryClient, session: Session): Promise<void> {
  queryClient.setQueryData(sessionKeys.all, session)
  await queryClient.resetQueries({ predicate: (query) => query.queryKey[0] !== sessionKeys.all[0] })
}

/** `replaceSession` bound to the app's query client. */
export function useReplaceSession(): (session: Session) => Promise<void> {
  const queryClient = useQueryClient()
  return (session) => replaceSession(queryClient, session)
}
