import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { writeCollection } from '@/server/storage'
import { categories, makeTransaction } from '@/test/fixtures'
import { renderRoute } from '@/test/render'
import { BudgetsPage } from './BudgetsPage'

describe('BudgetsPage', () => {
  beforeEach(() => {
    writeCollection('categories', categories)
    writeCollection('transactions', [makeTransaction({ categoryId: 'food' })])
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
})
