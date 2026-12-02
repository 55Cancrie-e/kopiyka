import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { seedForTest } from '@/test/api'
import { categories, makeTransaction } from '@/test/fixtures'
import { renderRoute } from '@/test/render'
import { BudgetsPage } from './BudgetsPage'

describe('BudgetsPage', () => {
  beforeEach(async () => {
    await seedForTest({ categories, transactions: [makeTransaction({ categoryId: 'food' })] })
  })

  it('explains why a category in use cannot be deleted', async () => {
    const user = userEvent.setup()
    renderRoute('/budgets', BudgetsPage)

    await user.click(await screen.findByRole('button', { name: 'Edit Groceries' }))
    await user.click(screen.getByRole('button', { name: 'Delete category' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This category is used by 1 transaction. Move or delete them first.',
    )
  })

  it('locks the type of a category in use', async () => {
    const user = userEvent.setup()
    renderRoute('/budgets', BudgetsPage)

    await user.click(await screen.findByRole('button', { name: 'Edit Groceries' }))

    expect(screen.getByRole('radio', { name: 'Income' })).toBeDisabled()
    expect(
      screen.getByText('This category has transactions, so it stays expense.'),
    ).toBeInTheDocument()
  })
})
