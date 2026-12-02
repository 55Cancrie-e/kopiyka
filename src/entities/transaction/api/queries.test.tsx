import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import type { TransactionPage } from '@contract/api'
import { DEFAULT_FILTERS } from '@contract/filters'
import { apiServer } from '@/test/api'
import { makeTransaction } from '@/test/fixtures'
import { transactionKeys, useDeleteTransaction } from './queries'

const page = (ids: string[]): TransactionPage => ({
  items: ids.map((id) => makeTransaction({ id })),
  total: ids.length,
  page: 1,
  pageCount: 1,
  totals: { income: 0, expense: 0 },
})

describe('useDeleteTransaction', () => {
  it('removes a deleted transaction from every cached page and restores it on failure', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const all = transactionKeys.list(DEFAULT_FILTERS)
    const searched = transactionKeys.list({ ...DEFAULT_FILTERS, query: 'cinema' })
    queryClient.setQueryData(all, page(['a', 'b']))
    queryClient.setQueryData(searched, page(['b']))

    let release = () => {}
    apiServer.use(
      http.delete('*/api/transactions/:id', async () => {
        await new Promise<void>((resolve) => (release = resolve))
        return HttpResponse.json(
          { error: { code: 'internal_error', message: 'Down.' } },
          { status: 500 },
        )
      }),
    )
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
    const { result } = renderHook(() => useDeleteTransaction(), { wrapper })

    act(() => result.current.mutate('b'))
    const ids = (key: readonly unknown[]) =>
      queryClient.getQueryData<TransactionPage>(key)?.items.map((item) => item.id)

    await waitFor(() => expect(ids(all)).toEqual(['a']))
    expect(ids(searched)).toEqual([])

    release()
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(ids(all)).toEqual(['a', 'b'])
    expect(ids(searched)).toEqual(['b'])
  })

  it('puts nothing back when the session ended, since the cache now belongs to someone else', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const all = transactionKeys.list(DEFAULT_FILTERS)
    queryClient.setQueryData(all, page(['a', 'b']))
    apiServer.use(
      http.delete('*/api/transactions/:id', () =>
        HttpResponse.json({ error: { code: 'no_session', message: 'Gone.' } }, { status: 401 }),
      ),
    )
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
    const { result } = renderHook(() => useDeleteTransaction(), { wrapper })

    act(() => result.current.mutate('a'))

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).toMatchObject({ code: 'no_session' })
    expect(queryClient.getQueryData<TransactionPage>(all)?.items.map((t) => t.id)).toEqual(['b'])
  })
})
