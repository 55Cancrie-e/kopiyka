import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { Db } from '../db/client'
import { users } from '../db/schema'
import { createTestDb } from '../test/db'
import { createMember } from '../test/users'
import { signIn } from './accounts'
import { findSession } from './sessions'

// Lets a test hand signIn a stale view of the browser's session, as a concurrent request would.
vi.mock('./sessions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./sessions')>()
  return { ...actual, findSession: vi.fn(actual.findSession) }
})

let db: Db

beforeAll(async () => {
  db = await createTestDb()
})

describe('signIn racing a sign-up in another tab', () => {
  it('never deletes a member it took for a guest', async () => {
    await createMember(db, { email: 'account@example.com' })
    // This browser's guest finished signing up in another tab after signIn looked at it.
    const justSignedUp = await createMember(db, { email: 'other@example.com' })
    vi.mocked(findSession).mockResolvedValueOnce({
      user: { id: justSignedUp.userId, kind: 'guest', email: null },
      expiresAt: new Date(Date.now() + 60_000),
      renewed: false,
    })

    await signIn(db, {
      token: justSignedUp.token,
      email: 'account@example.com',
      password: 'correct horse',
    })

    expect(await db.select().from(users).where(eq(users.id, justSignedUp.userId))).toHaveLength(1)
    expect(await findSession(db, justSignedUp.token)).toBeNull()
  })
})
