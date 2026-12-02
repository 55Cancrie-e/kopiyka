import type { ReactNode } from 'react'
import { useSession } from '@/entities/session'
import { PageSkeleton } from '@/shared/ui/PageSkeleton'
import { QueryError } from '@/shared/ui/QueryError'

/**
 * Renders the app only once the visitor has a session. Starting it here, once, keeps two
 * parallel first requests from creating two guest workspaces.
 */
export function SessionGate({ children }: { children: ReactNode }) {
  const session = useSession()

  if (session.isPending) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <PageSkeleton />
      </div>
    )
  }
  if (session.isError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <QueryError error={session.error} onRetry={() => void session.refetch()} />
      </div>
    )
  }
  return children
}
