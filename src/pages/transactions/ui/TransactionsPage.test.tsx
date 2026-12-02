import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { seedForTest } from '@/test/api'
import { categories, makeTransaction } from '@/test/fixtures'
import { renderRoute } from '@/test/render'
import { TransactionsPage } from './TransactionsPage'

const renderPage = (url = '/transactions') => renderRoute('/transactions', TransactionsPage, url)

describe('TransactionsPage', () => {
  beforeEach(async () => {
    await seedForTest({ categories })
  })

  it('adds a transaction and shows it in the list', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Add your first transaction' }))
    const dialog = screen.getByRole('dialog', { name: 'Add transaction' })
    await user.type(within(dialog).getByLabelText('Amount'), '845,35')
    await user.selectOptions(within(dialog).getByLabelText('Category'), 'Groceries')
    await user.type(within(dialog).getByLabelText('Note'), 'Silpo')
    await user.click(within(dialog).getByRole('button', { name: 'Add transaction' }))

    const row = await screen.findByRole('row', { name: /Silpo/ })
    expect(within(row).getByText('-₴845.35')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('explains what is missing instead of saving', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Add your first transaction' }))
    const dialog = screen.getByRole('dialog', { name: 'Add transaction' })
    await user.click(within(dialog).getByRole('button', { name: 'Add transaction' }))

    expect(await within(dialog).findByText('Enter an amount.')).toBeInTheDocument()
    expect(within(dialog).getByText('Choose a category.')).toBeInTheDocument()
    expect(within(dialog).getByLabelText('Amount')).toHaveAttribute('aria-invalid', 'true')
  })

  it('only offers categories that match the chosen type', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Add your first transaction' }))
    const dialog = screen.getByRole('dialog', { name: 'Add transaction' })
    const category = within(dialog).getByLabelText('Category')
    expect(within(category).queryByRole('option', { name: 'Salary' })).not.toBeInTheDocument()

    await user.click(within(dialog).getByRole('radio', { name: 'Income' }))
    expect(within(category).getByRole('option', { name: 'Salary' })).toBeInTheDocument()
  })

  it('applies filters from the URL', async () => {
    await seedForTest({
      categories,
      transactions: [
        makeTransaction({ note: 'Silpo' }),
        makeTransaction({ note: 'ATB' }),
        makeTransaction({ categoryId: 'cafes', note: 'Flat white' }),
      ],
    })
    renderPage('/transactions?q=silpo')

    expect(await screen.findByRole('row', { name: /Silpo/ })).toBeInTheDocument()
    expect(screen.queryByRole('row', { name: /ATB/ })).not.toBeInTheDocument()
    expect(screen.getByRole('searchbox')).toHaveValue('silpo')
  })

  it('deletes a transaction after confirmation', async () => {
    await seedForTest({ categories, transactions: [makeTransaction({ note: 'Cinema' })] })
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: /^Edit Groceries/ }))
    const dialog = screen.getByRole('dialog', { name: 'Edit transaction' })
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }))
    await user.click(within(dialog).getByRole('button', { name: 'Click again to delete' }))

    await waitFor(() =>
      expect(screen.queryByRole('row', { name: /Cinema/ })).not.toBeInTheDocument(),
    )
    expect(await screen.findByText('No transactions yet')).toBeInTheDocument()
  })
})
