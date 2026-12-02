import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { useSettings } from '@/shared/preferences'
import { startMember } from '@/test/api'
import { renderRoute } from '@/test/render'
import { SignedOutNotice } from './SignedOutNotice'

const sessionLoaded = (queryClient: ReturnType<typeof renderRoute>['queryClient']) =>
  waitFor(() => expect(queryClient.getQueryData(['session'])).toBeDefined())

describe('SignedOutNotice', () => {
  it('remembers a member', async () => {
    useSettings.setState({ wasMember: false })
    await startMember()

    renderRoute('/', SignedOutNotice)

    await waitFor(() => expect(useSettings.getState().wasMember).toBe(true))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('tells a returning member they were signed out until they close it', async () => {
    useSettings.setState({ wasMember: true })

    renderRoute('/', SignedOutNotice)

    expect(await screen.findByRole('dialog', { name: "You've been signed out" })).toHaveTextContent(
      'Sign in to see your data.',
    )
    await userEvent.setup().click(screen.getByRole('button', { name: 'Not now' }))
    expect(useSettings.getState().wasMember).toBe(false)

    cleanup()
    const { queryClient } = renderRoute('/', SignedOutNotice)
    await sessionLoaded(queryClient)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('says nothing to a guest who was never a member', async () => {
    useSettings.setState({ wasMember: false })

    const { queryClient } = renderRoute('/', SignedOutNotice)

    await sessionLoaded(queryClient)
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
