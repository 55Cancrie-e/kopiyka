import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { apiServer } from '@/test/api'
import { apiClient } from '@/shared/api'
import { SessionGate } from './SessionGate'

function Categories() {
  const { data } = useQuery({ queryKey: ['categories'], queryFn: apiClient.categories.list })
  return <p>{data ? `${data.length} categories` : 'loading'}</p>
}

describe('SessionGate', () => {
  it('bootstraps the session before rendering routes', async () => {
    const log: string[] = []
    apiServer.events.on('request:start', ({ request }) => {
      log.push(`${request.method} ${new URL(request.url).pathname}`)
    })
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <QueryClientProvider client={queryClient}>
        <SessionGate>
          <Categories />
        </SessionGate>
      </QueryClientProvider>,
    )

    expect(await screen.findByText('0 categories')).toBeInTheDocument()
    expect(log).toEqual(['POST /api/session', 'GET /api/categories'])
    apiServer.events.removeAllListeners()
  })
})
