import { createHash } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import type { Db } from '../db/client'
import { categories, sessions, transactions, users } from '../db/schema'
import { generateDemoData } from '../db/seed'
import { createTestDb } from '../test/db'
import { deleteInactiveGuests, ensureSession, findSession, resetUserData } from './sessions'

const DAY = 24 * 60 * 60 * 1000
let db: Db

beforeAll(async () => {
  db = await createTestDb()
})

const countOf = async (table: typeof categories | typeof transactions, userId: string) =>
  (await db.select().from(table).where(eq(table.userId, userId))).length

describe('ensureSession', () => {
  it('creates a guest with the demo data on first visit', async () => {
    const now = new Date('2026-12-15T10:00:00Z')
    const session = await ensureSession(db, { now })
    const demo = generateDemoData(new Date(2026, 11, 15, 12))

    expect(session.isNew).toBe(true)
    expect(session.user.kind).toBe('guest')
    expect(await countOf(categories, session.user.id)).toBe(demo.categories.length)
    expect(await countOf(transactions, session.user.id)).toBe(demo.transactions.length)
  })

  it('reuses a valid session', async () => {
    const first = await ensureSession(db, {})
    const again = await ensureSession(db, { token: first.token })

    expect(again.isNew).toBe(false)
    expect(again.user.id).toBe(first.user.id)
  })

  it('starts a new guest for an expired or unknown token', async () => {
    const now = new Date('2026-12-15T10:00:00Z')
    const first = await ensureSession(db, { now })
    const later = new Date(now.getTime() + 31 * DAY)

    const afterExpiry = await ensureSession(db, { token: first.token, now: later })
    const unknown = await ensureSession(db, { token: 'not-a-real-token', now: later })

    expect(afterExpiry.isNew).toBe(true)
    expect(afterExpiry.user.id).not.toBe(first.user.id)
    expect(unknown.isNew).toBe(true)
  })

  it('renews a session with under 15 days left', async () => {
    const now = new Date('2026-12-15T10:00:00Z')
    const first = await ensureSession(db, { now })
    const later = new Date(now.getTime() + 20 * DAY)

    const found = await findSession(db, first.token, later)

    expect(found?.renewed).toBe(true)
    expect(found!.expiresAt.getTime()).toBe(later.getTime() + 30 * DAY)
  })

  it('stores only a hash of the token', async () => {
    const session = await ensureSession(db, {})
    const hash = createHash('sha256').update(session.token).digest('hex')

    const rows = await db.select().from(sessions).where(eq(sessions.userId, session.user.id))
    expect(rows.map((row) => row.id)).toEqual([hash])
  })

  it("seeds from the client's local date", async () => {
    // 22:30 UTC on 30 November is already 1 December in Kyiv; the salary lands on the 1st.
    const now = new Date('2026-11-30T22:30:00Z')
    const session = await ensureSession(db, { now, clientToday: '2026-12-01' })

    const rows = await db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, session.user.id))
    expect(rows.some((row) => row.date === '2026-12-01')).toBe(true)
  })

  it('ignores a client date more than a day off', async () => {
    const now = new Date('2026-11-30T12:00:00Z')
    const session = await ensureSession(db, { now, clientToday: '2027-06-01' })

    const rows = await db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, session.user.id))
    expect(rows.every((row) => row.date <= '2026-11-30')).toBe(true)
  })
})

describe('deleteInactiveGuests', () => {
  it('deletes guests inactive for 14 days and keeps the rest', async () => {
    const now = new Date('2027-03-01T00:00:00Z')
    const [stale] = await db
      .insert(users)
      .values({ lastSeenAt: new Date(now.getTime() - 15 * DAY) })
      .returning()
    const [recent] = await db
      .insert(users)
      .values({ lastSeenAt: new Date(now.getTime() - 2 * DAY) })
      .returning()

    await deleteInactiveGuests(db, now)

    const left = await db.select().from(users)
    expect(left.some((user) => user.id === stale!.id)).toBe(false)
    expect(left.some((user) => user.id === recent!.id)).toBe(true)
  })
})

describe('resetUserData', () => {
  it('resets to defaults or demo data', async () => {
    const session = await ensureSession(db, {})
    const userId = session.user.id

    await resetUserData(db, userId, { withDemo: false })
    expect(await countOf(transactions, userId)).toBe(0)
    expect(await countOf(categories, userId)).toBe(11)

    await resetUserData(db, userId, { withDemo: true, today: '2026-12-15' })
    expect(await countOf(transactions, userId)).toBeGreaterThan(200)
  })
})
