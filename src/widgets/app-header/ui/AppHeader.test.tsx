import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { useSettings } from '@/shared/preferences'
import { startMember } from '@/test/api'
import { renderRoute } from '@/test/render'
import { AppHeader } from './AppHeader'

describe('AppHeader', () => {
  it('offers sign-in and sign-up to a guest', async () => {
    renderRoute('/', AppHeader)

    expect(await screen.findByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in')
    expect(screen.getByRole('link', { name: 'Create account' })).toHaveAttribute('href', '/sign-up')
  })

  it('shows a member their email and signs them out', async () => {
    await startMember()
    useSettings.setState({ wasMember: true })
    renderRoute('/', AppHeader)

    expect(await screen.findByText('ann@example.com')).toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Sign out' }))

    expect(await screen.findByRole('link', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.queryByText('ann@example.com')).toBeNull()
    expect(useSettings.getState().wasMember).toBe(false)
  })
})
