import { beforeAll, describe, expect, it } from 'vitest'
import type { Db } from '../db/client'
import { transactions } from '../db/schema'
import { createTestDb } from '../test/db'
import { createUser } from '../test/users'
import { createCategory, deleteCategory, listCategories, updateCategory } from './categories'
import { createTransaction } from './transactions'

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

  it('answers duplicate_name when the same name is created twice at once', async () => {
    const userId = await createUser(db)

    const results = await Promise.allSettled([
      createCategory(db, userId, books),
      createCategory(db, userId, books),
    ])

    expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected'])
    expect(results.find((r) => r.status === 'rejected')?.reason).toMatchObject({
      status: 409,
      code: 'duplicate_name',
    })
  })

  // PGlite runs queries in the order they are sent, so the order of the two calls below decides
  // which write reaches the database first.
  describe('when a transaction is added while its category is deleted', () => {
    async function race(first: 'create' | 'delete') {
      const userId = await createUser(db)
      const category = await createCategory(db, userId, books)
      const input = {
        type: 'expense' as const,
        amount: 100,
        categoryId: category.id,
        date: '2026-11-02',
        note: '',
      }
      const create = () => createTransaction(db, userId, input)
      const remove = () => deleteCategory(db, userId, category.id)
      const [a, b] = await Promise.allSettled(
        first === 'create' ? [create(), remove()] : [remove(), create()],
      )
      return first === 'create' ? { created: a, deleted: b } : { deleted: a, created: b }
    }

    it('keeps the transaction and answers category_in_use', async () => {
      const { created, deleted } = await race('create')

      expect(created.status).toBe('fulfilled')
      expect(deleted.status === 'rejected' && deleted.reason).toMatchObject({
        status: 409,
        code: 'category_in_use',
        details: { count: 1 },
      })
    })

    it('deletes the category and refuses the transaction', async () => {
      const { created, deleted } = await race('delete')

      expect(deleted.status).toBe('fulfilled')
      expect(created.status === 'rejected' && created.reason).toMatchObject({
        status: 400,
        code: 'validation_error',
      })
    })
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
