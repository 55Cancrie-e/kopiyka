import { QueryClient } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { replaceSession } from './replaceSession'

describe('replaceSession', () => {
  it('swaps the session and drops data loaded for the old user', async () => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(['session'], { user: { id: 'guest', kind: 'guest', email: null } })
    queryClient.setQueryData(['categories'], [{ id: 'private' }])
    const member = { user: { id: 'member', kind: 'member', email: 'ann@example.com' } } as const

    await replaceSession(queryClient, member)

    expect(queryClient.getQueryData(['session'])).toEqual(member)
    expect(queryClient.getQueryData(['categories'])).toBeUndefined()
  })
})
