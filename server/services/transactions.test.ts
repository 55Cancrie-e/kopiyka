import { DEFAULT_FILTERS, type TransactionFilters } from '@contract/filters'
import type { TransactionInput } from '@contract/domain'
import { beforeAll, describe, expect, it } from 'vitest'
import type { Db } from '../db/client'
import { createTestDb } from '../test/db'
import { createUser } from '../test/users'
import { listCategories } from './categories'
import {
  createTransaction,
  deleteTransaction,
  exportTransactions,
  importTransactions,
  listTransactions,
  updateTransaction,
} from './transactions'

let db: Db

beforeAll(async () => {
  db = await createTestDb()
})

/** A user with default categories and three transactions, like the old client-side tests. */
async function setup() {
  const userId = await createUser(db)
  const ids = new Map((await listCategories(db, userId)).map((c) => [c.name, c.id]))
  const id = (name: string) => ids.get(name)!
  const add = (input: Partial<TransactionInput>) =>
    createTransaction(db, userId, {
      type: 'expense',
      amount: 100_00,
      categoryId: id('Groceries'),
      date: '2026-11-10',
      note: '',
      ...input,
    })
  const salary = await add({
    type: 'income',
    categoryId: id('Salary'),
    amount: 50_000_00,
    date: '2026-11-05',
  })
  const groceries = await add({ note: 'Silpo', amount: 800_00, date: '2026-11-12' })
  const coffee = await add({ categoryId: id('Cafés'), amount: 90_00, date: '2026-10-28' })
  const list = async (overrides: Partial<TransactionFilters>) =>
    (await listTransactions(db, userId, { ...DEFAULT_FILTERS, ...overrides })).items.map(
      (t) => t.id,
    )
  return { userId, id, add, list, salary, groceries, coffee }
}

describe('listTransactions', () => {
  it('filters by type and category', async () => {
    const { list, id, salary, coffee } = await setup()
    expect(await list({ type: 'income' })).toEqual([salary.id])
    expect(await list({ categoryId: id('Cafés') })).toEqual([coffee.id])
  })

  it('ignores a category that no longer exists', async () => {
    const { list } = await setup()
    expect(await list({ categoryId: '3f1c2a7e-8b4d-4c2a-9f1e-1a2b3c4d5e6f' })).toHaveLength(3)
    expect(await list({ categoryId: 'deleted' })).toHaveLength(3)
  })

  it('ignores a category that does not match the type filter', async () => {
    const { list, id, salary } = await setup()
    expect(await list({ type: 'income', categoryId: id('Groceries') })).toEqual([salary.id])
  })

  it('filters by an inclusive date range', async () => {
    const { list, salary, groceries } = await setup()
    expect(await list({ from: '2026-11-05', to: '2026-11-12' })).toEqual([groceries.id, salary.id])
  })

  it('searches notes and category names, case-insensitively', async () => {
    const { list, add, groceries, coffee } = await setup()
    expect(await list({ query: 'SILPO' })).toEqual([groceries.id])
    expect(await list({ query: 'café' })).toEqual([coffee.id])
    const kyiv = await add({ note: 'Сільпо на Подолі' })
    expect(await list({ query: 'сільпо' })).toEqual([kyiv.id])
    expect(await list({ query: '100%' })).toEqual([])
  })

  it('sorts by amount', async () => {
    const { list, salary, groceries, coffee } = await setup()
    expect(await list({ sort: 'amount-asc' })).toEqual([coffee.id, groceries.id, salary.id])
  })

  it('breaks date ties by creation time', async () => {
    const { list, add } = await setup()
    const first = await add({ date: '2026-11-20' })
    const second = await add({ date: '2026-11-20' })
    const newest = await list({ sort: 'date-desc' })
    expect(newest.slice(0, 2)).toEqual([second.id, first.id])
  })

  it('returns the requested page', async () => {
    const { userId, add } = await setup()
    for (let i = 0; i < 27; i++) await add({ date: '2026-09-01' })
    const page = await listTransactions(db, userId, { ...DEFAULT_FILTERS, page: 2 })
    expect(page).toMatchObject({ page: 2, pageCount: 2, total: 30 })
    expect(page.items).toHaveLength(5)
  })

  it('clamps a page that is out of range', async () => {
    const { userId } = await setup()
    const far = await listTransactions(db, userId, { ...DEFAULT_FILTERS, page: 99 })
    expect(far.page).toBe(1)
    const none = await listTransactions(db, userId, { ...DEFAULT_FILTERS, query: 'nothing' })
    expect(none).toMatchObject({ items: [], page: 1, pageCount: 1, total: 0 })
  })

  it('totals cover every match, not just the page', async () => {
    const { userId, add } = await setup()
    for (let i = 0; i < 30; i++) await add({ amount: 1_00, date: '2026-09-01' })
    const page = await listTransactions(db, userId, DEFAULT_FILTERS)
    expect(page.totals).toEqual({ income: 50_000_00, expense: 800_00 + 90_00 + 30 * 1_00 })
  })
})

describe('writing transactions', () => {
  it('keeps the largest allowed amount exact', async () => {
    const { userId, add } = await setup()
    const big = await add({ amount: 99_999_999_999 })
    const page = await listTransactions(db, userId, { ...DEFAULT_FILTERS, sort: 'amount-desc' })
    expect(big.amount).toBe(99_999_999_999)
    expect(page.items[0]!.amount).toBe(99_999_999_999)
    expect(page.totals.expense).toBe(99_999_999_999 + 800_00 + 90_00)
  })

  it('rejects a category of the other type', async () => {
    const { add, id } = await setup()
    await expect(add({ type: 'income', categoryId: id('Groceries') })).rejects.toMatchObject({
      status: 400,
      code: 'validation_error',
    })
  })

  it("answers not_found for another user's transaction", async () => {
    const { salary } = await setup()
    const stranger = await setup()
    const notFound = { status: 404, code: 'not_found' }
    await expect(
      updateTransaction(db, stranger.userId, salary.id, {
        type: 'expense',
        amount: 1,
        categoryId: stranger.id('Groceries'),
        date: '2026-11-01',
        note: '',
      }),
    ).rejects.toMatchObject(notFound)
    await expect(deleteTransaction(db, stranger.userId, salary.id)).rejects.toMatchObject(notFound)
  })

  it('updates and deletes its own transaction', async () => {
    const { userId, id, groceries, list } = await setup()
    const updated = await updateTransaction(db, userId, groceries.id, {
      type: 'expense',
      amount: 123_45,
      categoryId: id('Cafés'),
      date: '2026-11-13',
      note: 'Lunch',
    })
    expect(updated).toMatchObject({ amount: 123_45, note: 'Lunch', categoryId: id('Cafés') })
    await deleteTransaction(db, userId, groceries.id)
    expect(await list({})).not.toContain(groceries.id)
  })

  it('imports all rows or none', async () => {
    const { userId, id } = await setup()
    const stranger = await setup()
    const row = { type: 'expense' as const, amount: 5_00, date: '2026-11-01', note: 'Import' }

    await expect(
      importTransactions(db, userId, [
        { ...row, categoryId: id('Groceries') },
        { ...row, categoryId: stranger.id('Groceries') },
      ]),
    ).rejects.toMatchObject({ code: 'validation_error' })
    expect((await listTransactions(db, userId, DEFAULT_FILTERS)).total).toBe(3)

    const result = await importTransactions(db, userId, [{ ...row, categoryId: id('Groceries') }])
    expect(result).toEqual({ imported: 1 })
  })

  it('exports every match, not just one page', async () => {
    const { userId, add } = await setup()
    for (let i = 0; i < 30; i++) await add({ date: '2026-09-01' })
    expect(await exportTransactions(db, userId, DEFAULT_FILTERS)).toHaveLength(33)
  })
})
