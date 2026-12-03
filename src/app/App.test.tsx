import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { defaultCategories } from '../../server/db/seed'
import { useSettings } from '@/shared/preferences'
import { endAllSessions, seedForTest, startMember } from '@/test/api'
import { App } from './index'

beforeEach(() => {
  // jsdom has no matchMedia; the theme follows the system setting through it.
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }) as unknown as MediaQueryList
})

describe('App', () => {
  it('shows the frame of the app in Ukrainian', async () => {
    useSettings.getState().setLanguage('uk')
    window.history.pushState({}, '', '/')
    render(<App />)

    // The first test in the file also loads the lazy page code, which can be slow under a full run.
    const header = await screen.findByRole('banner', {}, { timeout: 5000 })
    expect(within(header).getByText('Копійка')).toBeInTheDocument()
    expect(within(header).getByRole('link', { name: 'Операції' })).toBeInTheDocument()
    expect(within(header).getByRole('link', { name: 'Увійти' })).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toHaveTextContent(/Демо-дані на спільному сервері/)
    expect(document.documentElement.lang).toBe('uk')
    expect(document.title).toBe('Копійка')
  })

  it('signs out an open tab whose session ended', async () => {
    await startMember()
    await seedForTest({
      categories: [
        { id: 'private', name: 'Private', type: 'expense', color: '#2f7d5b', budget: null },
      ],
    })
    window.history.pushState({}, '', '/budgets')
    render(<App />)
    const user = userEvent.setup()
    expect(await screen.findByText('Private')).toBeInTheDocument()

    await endAllSessions()
    await user.click(screen.getByRole('link', { name: 'Transactions' }))

    expect(
      await screen.findByRole('dialog', { name: "You've been signed out" }),
    ).toBeInTheDocument()
    const header = screen.getByRole('banner')
    expect(within(header).getByRole('link', { name: 'Sign in' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Close' }))
    await user.click(within(header).getByRole('link', { name: 'Budgets' }))
    expect(screen.queryByText('Private')).toBeNull()
    expect(await screen.findAllByText(defaultCategories()[0]!.name)).not.toHaveLength(0)
    expect(screen.queryByText('Private')).toBeNull()
  })

  it('shows no signed-out notice after signing out on purpose', async () => {
    await startMember()
    window.history.pushState({}, '', '/budgets')
    render(<App />)
    const header = await screen.findByRole('banner')
    await waitFor(() => expect(useSettings.getState().wasMember).toBe(true))

    await userEvent.setup().click(await within(header).findByRole('button', { name: 'Sign out' }))

    expect(await within(header).findByRole('link', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: "You've been signed out" })).toBeNull()
    expect(useSettings.getState().wasMember).toBe(false)
  })

  it('shows no signed-out notice after deleting the account', async () => {
    await startMember()
    window.history.pushState({}, '', '/settings')
    render(<App />)
    const user = userEvent.setup()
    await waitFor(() => expect(useSettings.getState().wasMember).toBe(true))

    await user.click(await screen.findByRole('button', { name: 'Delete account' }))
    const dialog = screen.getByRole('dialog', { name: 'Delete account?' })
    await user.type(within(dialog).getByLabelText('Password'), 'correct horse')
    await user.click(within(dialog).getByRole('button', { name: 'Delete account' }))

    const header = screen.getByRole('banner')
    expect(await within(header).findByRole('link', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: "You've been signed out" })).toBeNull()
    expect(useSettings.getState().wasMember).toBe(false)
  })

  it('switches every page to Ukrainian and back without a reload', async () => {
    await startMember()
    window.history.pushState({}, '', '/settings')
    render(<App />)
    const user = userEvent.setup()

    await user.click(await screen.findByRole('radio', { name: 'Українська' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Налаштування' }),
    ).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('uk')
    await waitFor(() => expect(screen.getByRole('radio', { name: 'Українська' })).toHaveFocus())

    await user.click(within(screen.getByRole('banner')).getByRole('link', { name: 'Огляд' }))
    expect(await screen.findByRole('region', { name: 'Баланс' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/\d{4} р\.$/)
    expect(screen.getByText(/^Немає операцій за /)).toBeInTheDocument()

    await user.click(within(screen.getByRole('banner')).getByRole('link', { name: 'Налаштування' }))
    await user.click(await screen.findByRole('radio', { name: 'English' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('en')

    await user.click(within(screen.getByRole('banner')).getByRole('link', { name: 'Dashboard' }))
    expect(await screen.findByRole('region', { name: 'Balance' })).toBeInTheDocument()
    expect(screen.getByText(/^No transactions in /)).toBeInTheDocument()
  })
})
