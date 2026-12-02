import { queryOptions, useQuery } from '@tanstack/react-query'
import { apiClient, type Session } from '@/shared/api'

/** Who the browser is signed in as. */
export type SessionUser = Session['user']

export const sessionKeys = {
  all: ['session'] as const,
}

/** The visitor's session, started once and kept: it only changes through auth actions. */
export const sessionQuery = queryOptions({
  queryKey: sessionKeys.all,
  queryFn: apiClient.session.ensure,
  staleTime: Infinity,
  retry: false,
})

export function useSession() {
  return useQuery(sessionQuery)
}

/** The signed-in user. Undefined only before the first answer, never inside SessionGate. */
export function useSessionUser(): SessionUser | undefined {
  return useQuery({ ...sessionQuery, select: (session) => session.user }).data
}
