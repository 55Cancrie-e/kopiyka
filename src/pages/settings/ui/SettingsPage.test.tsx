import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { apiClient } from '@/shared/api'
import { useSettings } from '@/shared/preferences'
import { startMember } from '@/test/api'
import { renderRoute } from '@/test/render'
import { SettingsPage } from './SettingsPage'

const GUEST_TEXT =
  'Your data lives in this browser only. Create an account to keep it and open it on other devices.'

async function changePassword(current: string, next: string) {
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Current password'), current)
  await user.type(screen.getByLabelText('New password'), next)
  await user.click(screen.getByRole('button', { name: 'Change password' }))
}

async function deleteAccount(password: string) {
  const user = userEvent.setup()
  await user.click(await screen.findByRole('button', { name: 'Delete account' }))
  const dialog = screen.getByRole('dialog', { name: 'Delete account?' })
  await user.type(within(dialog).getByLabelText('Password'), password)
  await user.click(within(dialog).getByRole('button', { name: 'Delete account' }))
  return dialog
}

describe('SettingsPage', () => {
  it('points to CSV export for a copy of the data', () => {
    renderRoute('/settings', SettingsPage)

    expect(
      screen.getByText('Export a CSV from Transactions if you want a copy.'),
    ).toBeInTheDocument()
  })

  it('invites a guest to create an account', async () => {
    renderRoute('/settings', SettingsPage)

    expect(await screen.findByText(GUEST_TEXT)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Create account' })).toHaveAttribute('href', '/sign-up')
  })

  it('changes the password', async () => {
    await startMember()
    renderRoute('/settings', SettingsPage)

    await changePassword('correct horse', 'new horse 2')

    expect(await screen.findByText('Password changed.')).toBeInTheDocument()
  })

  it('says when the current password is wrong', async () => {
    await startMember()
    renderRoute('/settings', SettingsPage)

    await changePassword('wrong horse', 'new horse 2')

    expect(await screen.findByRole('alert')).toHaveTextContent('The password is incorrect.')
  })

  it('deletes the account', async () => {
    await startMember()
    useSettings.setState({ wasMember: true })
    renderRoute('/settings', SettingsPage)
    expect(await screen.findByText('ann@example.com')).toBeInTheDocument()

    await deleteAccount('correct horse')

    expect(await screen.findByText(GUEST_TEXT)).toBeInTheDocument()
    expect(screen.queryByText('ann@example.com')).toBeNull()
    expect(useSettings.getState().wasMember).toBe(false)
  })

  it('keeps the account on a wrong password', async () => {
    await startMember()
    renderRoute('/settings', SettingsPage)

    const dialog = await deleteAccount('wrong horse')

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('The password is incorrect.')
    expect(screen.getByText('ann@example.com')).toBeInTheDocument()
  })

  it('switches the language to Ukrainian and remembers it', async () => {
    renderRoute('/settings', SettingsPage)

    await userEvent.setup().click(screen.getByRole('radio', { name: 'Українська' }))

    expect(screen.getByRole('heading', { level: 1, name: 'Налаштування' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'English' })).not.toBeChecked()
    expect(screen.getByText('Українська')).toHaveAttribute('lang', 'uk')
    expect(screen.getByText('English')).toHaveAttribute('lang', 'en')
    const saved = JSON.parse(localStorage.getItem('kopiyka:v1:settings')!) as {
      state: { language: string }
    }
    expect(saved.state.language).toBe('uk')
  })

  it('clears the data in Ukrainian and keeps Ukrainian default categories', async () => {
    useSettings.getState().setLanguage('uk')
    await startMember()
    renderRoute('/settings', SettingsPage)
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Очистити всі дані' }))
    const dialog = screen.getByRole('dialog', { name: 'Очистити всі дані?' })
    await user.click(within(dialog).getByRole('button', { name: 'Очистити дані' }))

    expect(await screen.findByText('Усі дані видалено.')).toBeInTheDocument()
    const names = (await apiClient.categories.list()).map((category) => category.name)
    expect(names).toContain('Продукти')
  })
})
