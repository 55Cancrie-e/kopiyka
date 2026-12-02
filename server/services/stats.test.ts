import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import type { Db } from '../db/client'
import { transactions } from '../db/schema'
import { summarizeMonth } from '../lib/stats'
import { createTestDb } from '../test/db'
import { createUser } from '../test/users'
import { listCategories } from './categories'
import { monthlyTrend, monthSummary } from './stats'

let db: Db

beforeAll(async () => {
  db = await createTestDb()
})

async function allTransactions(userId: string) {
  const rows = await db.select().from(transactions).where(eq(transactions.userId, userId))
  return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }))
}

describe('statistics', () => {
  it('matches summarizeMonth on the same data', async () => {
    const userId = await createUser(db, { withDemo: true, today: new Date(2026, 10, 20, 12) })
    const expected = summarizeMonth(
      await allTransactions(userId),
      await listCategories(db, userId),
      '2026-10',
    )

    expect(await monthSummary(db, userId, '2026-10')).toEqual(expected)
  })

  it('fills months without transactions with zeros', async () => {
    const userId = await createUser(db, { withDemo: true, today: new Date(2026, 10, 20, 12) })

    const trend = await monthlyTrend(db, userId, '2027-02', 6)

    expect(trend.map((entry) => entry.month)).toEqual([
      '2026-09',
      '2026-10',
      '2026-11',
      '2026-12',
      '2027-01',
      '2027-02',
    ])
    expect(trend[0]!.income).toBeGreaterThan(0)
    expect(trend.slice(3)).toEqual([
      { month: '2026-12', income: 0, expense: 0 },
      { month: '2027-01', income: 0, expense: 0 },
      { month: '2027-02', income: 0, expense: 0 },
    ])
  })

  it('ignores other users', async () => {
    await createUser(db, { withDemo: true })
    const empty = await createUser(db)

    expect((await monthSummary(db, empty, '2026-11')).transactionCount).toBe(0)
    expect((await monthlyTrend(db, empty, '2026-11', 6)).every((m) => m.income === 0)).toBe(true)
  })
})
