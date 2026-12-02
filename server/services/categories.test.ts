import { beforeAll, describe, expect, it } from 'vitest'
import type { Db } from '../db/client'
import { transactions } from '../db/schema'
import { createTestDb } from '../test/db'
import { createUser } from '../test/users'
import { createCategory, deleteCategory, listCategories, updateCategory } from './categories'

let db: Db

beforeAll(async () => {
  db = await createTestDb()
})

const books = { name: 'Books', type: 'expense' as const, color: '#2f7d5b', budget: null }

async function addTransaction(userId: string, categoryId: string) {
  await db.insert(transactions).values({
    userId,
    type: 'expense',
    amount: 25_000,
    categoryId,
    date: '2026-11-02',
    note: '',
    noteKey: '',
  })
}

describe('categories', () => {
  it('lists categories with how many transactions use them', async () => {
    const userId = await createUser(db)
    const category = await createCategory(db, userId, books)
    await addTransaction(userId, category.id)

    const list = await listCategories(db, userId)

    expect(list.find((c) => c.id === category.id)?.transactionCount).toBe(1)
    expect(list.find((c) => c.name === 'Salary')?.transactionCount).toBe(0)
    expect(list.map((c) => c.type)).toEqual([...list.map((c) => c.type)].sort())
  })

  it('refuses a duplicate name ignoring case', async () => {
    const userId = await createUser(db)
    await createCategory(db, userId, { ...books, name: 'Їжа' })

    await expect(createCategory(db, userId, { ...books, name: 'їжа' })).rejects.toMatchObject({
      status: 409,
      code: 'duplicate_name',
    })
    await expect(createCategory(db, userId, { ...books, name: 'groceries' })).rejects.toMatchObject(
      { code: 'duplicate_name' },
    )
  })

  it('refuses to change the type of a category in use', async () => {
    const userId = await createUser(db)
    const category = await createCategory(db, userId, books)
    await addTransaction(userId, category.id)

    await expect(
      updateCategory(db, userId, category.id, { ...books, type: 'income' }),
    ).rejects.toMatchObject({ status: 409, code: 'type_locked' })
  })

  it('refuses to delete a category that still has transactions', async () => {
    const userId = await createUser(db)
    const category = await createCategory(db, userId, books)
    await addTransaction(userId, category.id)

    const error = await deleteCategory(db, userId, category.id).catch((e: unknown) => e)

    expect(error).toMatchObject({ status: 409, code: 'category_in_use', details: { count: 1 } })
    expect((error as Error).message).toMatch(/used by 1 transaction\./)
  })

  it('deletes an unused category', async () => {
    const userId = await createUser(db)
    const category = await createCategory(db, userId, books)

    await deleteCategory(db, userId, category.id)

    expect((await listCategories(db, userId)).some((c) => c.id === category.id)).toBe(false)
  })

  it("answers not_found for another user's category", async () => {
    const owner = await createUser(db)
    const stranger = await createUser(db)
    const category = await createCategory(db, owner, books)
    const notFound = { status: 404, code: 'not_found' }

    await expect(updateCategory(db, stranger, category.id, books)).rejects.toMatchObject(notFound)
    await expect(deleteCategory(db, stranger, category.id)).rejects.toMatchObject(notFound)
    await expect(deleteCategory(db, stranger, 'not-a-uuid')).rejects.toMatchObject(notFound)
  })
})
