import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { Session } from '@/shared/api'
import { useSettings } from '@/shared/preferences'
import { apiServer, createAccount } from '@/test/api'
import { renderRoute } from '@/test/render'
import { SignUpPage } from './SignUpPage'

async function fillIn(email: string, password: string) {
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Email'), email)
  await user.type(screen.getByLabelText('Password'), password)
  await user.click(screen.getByRole('button', { name: 'Create account' }))
}

async function fillInUkrainian(email: string, password: string) {
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Пошта'), email)
  await user.type(screen.getByLabelText('Пароль'), password)
  await user.click(screen.getByRole('button', { name: 'Створити акаунт' }))
}

describe('SignUpPage', () => {
  it('creates an account and leaves the page', async () => {
    const { router, queryClient } = renderRoute('/sign-up', SignUpPage)

    await fillIn(' New.Person@Example.com ', 'correct horse')

    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(queryClient.getQueryData<Session>(['session'])?.user).toMatchObject({
      kind: 'member',
      email: 'new.person@example.com',
    })
  })

  it('asks for a longer password', async () => {
    const sent: string[] = []
    apiServer.events.on('request:start', ({ request }) => sent.push(request.url))
    renderRoute('/sign-up', SignUpPage)

    await fillIn('short@example.com', 'short')

    expect(await screen.findByText('Use at least 8 characters.')).toBeInTheDocument()
    expect(sent.filter((url) => url.includes('/auth/'))).toEqual([])
  })

  it('says when the email is taken', async () => {
    await createAccount({ email: 'taken@example.com' })
    renderRoute('/sign-up', SignUpPage)

    await fillIn('taken@example.com', 'correct horse')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'An account with this email already exists.',
    )
  })

  it('asks for a longer password in Ukrainian', async () => {
    useSettings.getState().setLanguage('uk')
    renderRoute('/sign-up', SignUpPage)

    await fillInUkrainian('short@example.com', 'short')

    await waitFor(() =>
      expect(screen.getByLabelText('Пароль')).toHaveAccessibleDescription(
        'Пароль має бути щонайменше 8 символів.',
      ),
    )
  })

  it('says in Ukrainian when the email is taken', async () => {
    useSettings.getState().setLanguage('uk')
    await createAccount({ email: 'taken@example.com' })
    renderRoute('/sign-up', SignUpPage)

    await fillInUkrainian('taken@example.com', 'correct horse')

    expect(await screen.findByRole('alert')).toHaveTextContent('Акаунт із цією поштою вже існує.')
  })
})
