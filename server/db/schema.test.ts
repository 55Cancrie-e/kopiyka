import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb } from '../test/db'
import type { Db } from './client'
import { categories, transactions, users } from './schema'

let db: Db

beforeAll(async () => {
  db = await createTestDb()
})

async function newUserWithCategory(name = 'Food') {
  const [user] = await db.insert(users).values({}).returning()
  const [category] = await db
    .insert(categories)
    .values({
      userId: user!.id,
      name,
      nameKey: name.toLowerCase(),
      type: 'expense',
      color: '#2f7d5b',
    })
    .returning()
  return { user: user!, category: category! }
}

describe('database schema', () => {
  it("deletes a user's data with the user", async () => {
    const { user, category } = await newUserWithCategory()
    await db.insert(transactions).values({
      userId: user.id,
      type: 'expense',
      amount: 100,
      categoryId: category.id,
      date: '2026-11-30',
      note: '',
      noteKey: '',
    })

    await db.delete(users).where(eq(users.id, user.id))

    expect(await db.select().from(categories).where(eq(categories.userId, user.id))).toEqual([])
    expect(await db.select().from(transactions).where(eq(transactions.userId, user.id))).toEqual([])
  })

  it('rejects a second category with the same type and name in another case', async () => {
    const { user } = await newUserWithCategory('Їжа')
    const duplicate = db.insert(categories).values({
      userId: user.id,
      name: 'їжа',
      nameKey: 'їжа'.toLowerCase(),
      type: 'expense',
      color: '#2f7d5b',
    })
    await expect(duplicate).rejects.toThrow()
  })

  it('keeps the largest allowed amount exact', async () => {
    const { user, category } = await newUserWithCategory()
    const [row] = await db
      .insert(transactions)
      .values({
        userId: user.id,
        type: 'expense',
        amount: 99_999_999_999,
        categoryId: category.id,
        date: '2026-11-30',
        note: '',
        noteKey: '',
      })
      .returning()
    const [read] = await db.select().from(transactions).where(eq(transactions.id, row!.id))
    expect(read!.amount).toBe(99_999_999_999)
  })

  it("refuses a transaction pointing at another user's category", async () => {
    const { category } = await newUserWithCategory()
    const { user: other } = await newUserWithCategory()
    const foreign = db.insert(transactions).values({
      userId: other.id,
      type: 'expense',
      amount: 100,
      categoryId: category.id,
      date: '2026-11-30',
      note: '',
      noteKey: '',
    })
    await expect(foreign).rejects.toThrow()
  })

  it('refuses a member without credentials', async () => {
    await expect(db.insert(users).values({ kind: 'member' })).rejects.toThrow()
  })

  it('refuses a guest with an email', async () => {
    await expect(db.insert(users).values({ email: 'guest@example.com' })).rejects.toThrow()
  })

  it('refuses two users with one email', async () => {
    const member = { kind: 'member', email: 'same@example.com', passwordHash: 'hash' } as const
    await db.insert(users).values(member)
    await expect(db.insert(users).values(member)).rejects.toThrow()
  })
})
