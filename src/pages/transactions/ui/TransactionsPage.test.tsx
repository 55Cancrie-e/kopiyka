import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, onTestFinished } from 'vitest'
import { apiServer, seedForTest } from '@/test/api'
import { categories, makeTransaction } from '@/test/fixtures'
import { renderRoute } from '@/test/render'
import { TransactionsPage } from './TransactionsPage'

const renderPage = (url = '/transactions') => renderRoute('/transactions', TransactionsPage, url)

/** Collects the files the page downloads. jsdom has no object URLs, so they are stubbed. */
function captureDownloads() {
  const files: Blob[] = []
  const { createObjectURL, revokeObjectURL } = URL
  URL.createObjectURL = (blob: Blob) => {
    files.push(blob)
    return 'blob:csv'
  }
  URL.revokeObjectURL = () => {}
  onTestFinished(() => {
    URL.createObjectURL = createObjectURL
    URL.revokeObjectURL = revokeObjectURL
  })
  return files
}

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

  it("shows the server's page and totals", async () => {
    await seedForTest({
      categories,
      transactions: [
        // Newest, so it sits on page 1 and its amount shows on page 2 only in the totals.
        makeTransaction({
          type: 'income',
          categoryId: 'salary',
          amount: 1_000_00,
          note: 'Pay',
          date: '2026-11-30',
        }),
        ...Array.from({ length: 29 }, () => makeTransaction({ amount: 10_00 })),
      ],
    })
    renderPage('/transactions?page=2')

    expect(await screen.findByText('26–30 of 30')).toBeInTheDocument()
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument()
    expect(screen.getByText('+₴1,000.00')).toBeInTheDocument()
    expect(screen.getByText('-₴290.00')).toBeInTheDocument()
  })

  it('exports every match, not just the page', async () => {
    await seedForTest({
      categories,
      transactions: Array.from({ length: 30 }, () => makeTransaction({ note: 'Bulk' })),
    })
    const files = captureDownloads()
    const user = userEvent.setup()
    renderPage()

    await screen.findByText('30 transactions')
    await user.click(screen.getByRole('button', { name: 'Export CSV' }))

    await waitFor(() => expect(files).toHaveLength(1))
    const lines = (await files[0]!.text()).trim().split('\n')
    expect(lines).toHaveLength(31)
  })

  it('says so when the export stops at the row limit', async () => {
    await seedForTest({
      categories,
      transactions: Array.from({ length: 30 }, () => makeTransaction()),
    })
    // The real limit is 10,000 rows, too many for a test, so the export answers with fewer.
    apiServer.use(
      http.get('*/api/transactions/export', () =>
        HttpResponse.json(Array.from({ length: 10 }, () => makeTransaction())),
      ),
    )
    const files = captureDownloads()
    const user = userEvent.setup()
    renderPage()

    await screen.findByText('30 transactions')
    await user.click(screen.getByRole('button', { name: 'Export CSV' }))

    const dialog = await screen.findByRole('dialog', { name: 'Export incomplete' })
    expect(dialog).toHaveTextContent('The file has the first 10 of 30 transactions')
    expect(files).toHaveLength(1)
  })
})
