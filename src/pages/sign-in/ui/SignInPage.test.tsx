import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { Session } from '@/shared/api'
import { createAccount, startMember } from '@/test/api'
import { renderRoute } from '@/test/render'
import { SignInPage } from './SignInPage'

async function fillIn(email: string, password: string) {
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Email'), email)
  await user.type(screen.getByLabelText('Password'), password)
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
}

describe('SignInPage', () => {
  it('warns that guest entries will be deleted', async () => {
    renderRoute('/sign-in', SignInPage)

    expect(
      await screen.findByText('Anything added in this browser as a guest will be deleted.'),
    ).toBeInTheDocument()
  })

  it('signs in and leaves the page', async () => {
    await createAccount({ email: 'ann@example.com', password: 'correct horse' })
    const { router, queryClient } = renderRoute('/sign-in', SignInPage)

    await fillIn('ann@example.com', 'correct horse')

    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(queryClient.getQueryData<Session>(['session'])?.user.kind).toBe('member')
  })

  it('shows the same error for a wrong password', async () => {
    await createAccount({ email: 'ann@example.com', password: 'correct horse' })
    renderRoute('/sign-in', SignInPage)

    await fillIn('ann@example.com', 'wrong horse')

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect.')
  })

  it('sends members away', async () => {
    await startMember()
    const { router } = renderRoute('/sign-in', SignInPage)

    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })
})
