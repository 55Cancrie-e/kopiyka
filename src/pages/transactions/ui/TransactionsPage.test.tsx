import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, onTestFinished } from 'vitest'
import { MAX_EXPORT } from '@contract/api'
import { useSettings } from '@/shared/preferences'
import { apiServer, endAllSessions, seedForTest } from '@/test/api'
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

  it('groups thousands in the amount as it is typed', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Add your first transaction' }))
    const dialog = screen.getByRole('dialog', { name: 'Add transaction' })
    const amount = within(dialog).getByLabelText('Amount')
    await user.type(amount, '12500,5')
    expect(amount).toHaveValue('12,500.5')

    await user.selectOptions(within(dialog).getByLabelText('Category'), 'Groceries')
    await user.click(within(dialog).getByRole('button', { name: 'Add transaction' }))
    const row = await screen.findByRole('row', { name: /Groceries/ })
    expect(within(row).getByText('-₴12,500.50')).toBeInTheDocument()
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
    // The API sends one row past the limit when more match; seeding that many is too slow here.
    apiServer.use(
      http.get('*/api/transactions/export', () =>
        HttpResponse.json(Array.from({ length: MAX_EXPORT + 1 }, () => makeTransaction())),
      ),
    )
    const files = captureDownloads()
    const user = userEvent.setup()
    renderPage()

    await screen.findByText('30 transactions')
    await user.click(screen.getByRole('button', { name: 'Export CSV' }))

    const dialog = await screen.findByRole('dialog', { name: 'Export incomplete' })
    expect(dialog).toHaveTextContent('The file has the first 10,000 matching transactions')
    expect((await files[0]!.text()).trim().split('\n')).toHaveLength(MAX_EXPORT + 1)
  })

  it('refuses a file with an unclosed quote as a whole', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('No transactions yet')

    const file = new File(
      ['date,type,category,amount,note\n2026-11-01,expense,Groceries,1.00,"oops\n'],
      'broken.csv',
      { type: 'text/csv' },
    )
    await user.upload(document.querySelector<HTMLInputElement>('input[type="file"]')!, file)

    const dialog = await screen.findByRole('dialog', { name: 'Import finished' })
    expect(dialog).toHaveTextContent(
      'Nothing was imported. Line 2 has a quote that is never closed.',
    )
    expect(dialog).not.toHaveTextContent('Skipped')
  })
})

describe('TransactionsPage in Ukrainian', () => {
  beforeEach(async () => {
    useSettings.getState().setLanguage('uk')
    await seedForTest({ categories })
  })

  it('shows the page, counts and form errors in Ukrainian', async () => {
    await seedForTest({
      categories,
      transactions: Array.from({ length: 5 }, () => makeTransaction({ amount: 10_00 })),
    })
    const user = userEvent.setup()
    renderPage()

    expect(await screen.findByText('5 операцій')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Операції' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Додати операцію' }))
    const dialog = screen.getByRole('dialog', { name: 'Додати операцію' })
    await user.click(within(dialog).getByRole('button', { name: 'Додати операцію' }))

    expect(within(dialog).getByText('Введи суму.')).toBeInTheDocument()
    expect(within(dialog).getByText('Вибери категорію.')).toBeInTheDocument()
  })

  it('keeps the CSV format and reads its own export back', async () => {
    await seedForTest({
      categories,
      transactions: Array.from({ length: 3 }, () => makeTransaction({ amount: 1234_56 })),
    })
    const files = captureDownloads()
    const user = userEvent.setup()
    renderPage()

    await screen.findByText('3 операції')
    await user.click(screen.getByRole('button', { name: 'Експорт CSV' }))
    await waitFor(() => expect(files).toHaveLength(1))
    const csv = await files[0]!.text()
    const [header, first] = csv
      .replace(/^\uFEFF/, '')
      .trim()
      .split('\n')
    expect(header).toBe('date,type,category,amount,note')
    expect(first).toMatch(/,expense,.*,1234\.56,/)

    const input = document.querySelector<HTMLInputElement>('input[type="file"]')!
    await user.upload(input, new File([csv], 'export.csv', { type: 'text/csv' }))
    const report = await screen.findByRole('dialog', { name: 'Імпорт завершено' })
    expect(report).toHaveTextContent('Імпортовано 3 операції.')
  })

  it('says in Ukrainian how many rows one import takes', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Операцій ще немає')

    const rows = Array.from({ length: 5_001 }, () => '2026-11-01,expense,Groceries,1.00,')
    const file = new File([['date,type,category,amount,note', ...rows].join('\n')], 'big.csv', {
      type: 'text/csv',
    })
    await user.upload(document.querySelector<HTMLInputElement>('input[type="file"]')!, file)

    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByText(/Нічого не імпортовано/)).toHaveTextContent(
      'не більше 5 000 рядків',
    )
  })

  it('explains a skipped CSV row in Ukrainian', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Операцій ще немає')

    const file = new File(
      ['date,type,category,amount,note\n2026-11-01,spent,Groceries,1.00,\n'],
      'bad.csv',
      { type: 'text/csv' },
    )
    await user.upload(document.querySelector<HTMLInputElement>('input[type="file"]')!, file)

    const report = await screen.findByRole('dialog', { name: 'Імпорт завершено' })
    expect(report).toHaveTextContent('Пропущено 1 рядок:')
    expect(report).toHaveTextContent('Рядок 2: Тип має бути "income" або "expense".')
  })

  it('says in Ukrainian that a write after the session ended was not saved', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: 'Додати першу операцію' }))
    const dialog = screen.getByRole('dialog', { name: 'Додати операцію' })
    await user.type(within(dialog).getByLabelText('Сума'), '100')
    await user.selectOptions(within(dialog).getByLabelText('Категорія'), 'Groceries')

    await endAllSessions()
    await user.click(within(dialog).getByRole('button', { name: 'Додати операцію' }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Не вдалося зберегти: Сесія завершилась, тому це не збережено.',
    )
  })
})
