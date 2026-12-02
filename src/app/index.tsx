import { QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { RouterProvider } from 'react-router'
import { onSessionRenewed } from '@/shared/api'
import { createQueryClient } from './query/queryClient'
import { createRouter } from './router/routes'
import { SessionGate } from './session/SessionGate'

/** The app root: one query client and one router for the app's lifetime, behind the session. */
export function App() {
  const [queryClient] = useState(createQueryClient)
  const [router] = useState(createRouter)

  // A renewed session is a new guest workspace: nothing loaded before still applies.
  useEffect(() => onSessionRenewed(() => void queryClient.invalidateQueries()), [queryClient])

  return (
    <QueryClientProvider client={queryClient}>
      <SessionGate>
        <RouterProvider router={router} />
      </SessionGate>
    </QueryClientProvider>
  )
}
