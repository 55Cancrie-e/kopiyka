import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import type { Db } from '../db/client'
import { categories, sessions, transactions, users } from '../db/schema'
import { createTestDb } from '../test/db'
import { createMember } from '../test/users'
import {
  ATTEMPT_WINDOW_MS,
  changePassword,
  deleteAccount,
  signIn,
  signOut,
  signUp,
} from './accounts'
import { deleteInactiveGuests, ensureSession, findSession } from './sessions'

const PASSWORD = 'correct horse'
const DAY = 24 * 60 * 60 * 1000
let db: Db
let emails = 0

beforeAll(async () => {
  db = await createTestDb()
})

/** A fresh address for every test: the database is shared by the whole file. */
const newEmail = () => `person${++emails}@example.com`

const categoryCount = async (userId: string) =>
  (await db.select().from(categories).where(eq(categories.userId, userId))).length

const userExists = async (userId: string) =>
  (await db.select().from(users).where(eq(users.id, userId))).length === 1

describe('signUp', () => {
  it('turns the guest into a member and keeps the data', async () => {
    const guest = await ensureSession(db, {})
    const before = await categoryCount(guest.user.id)
    const email = newEmail()

    const result = await signUp(db, { token: guest.token, email, password: PASSWORD })

    expect(result.user).toEqual({ id: guest.user.id, kind: 'member', email })
    expect(await categoryCount(guest.user.id)).toBe(before)
  })

  it('replaces the session token', async () => {
    const guest = await ensureSession(db, {})

    const result = await signUp(db, { token: guest.token, email: newEmail(), password: PASSWORD })

    expect(result.token).not.toBe(guest.token)
    expect(await findSession(db, guest.token)).toBeNull()
    expect((await findSession(db, result.token))?.user.kind).toBe('member')
  })

  it('refuses a member', async () => {
    const member = await createMember(db, { email: newEmail() })

    await expect(
      signUp(db, { token: member.token, email: newEmail(), password: PASSWORD }),
    ).rejects.toMatchObject({ status: 409, code: 'already_member' })
  })

  it('refuses a taken email', async () => {
    const email = newEmail()
    await createMember(db, { email })
    const guest = await ensureSession(db, {})

    await expect(
      signUp(db, { token: guest.token, email, password: PASSWORD }),
    ).rejects.toMatchObject({
      status: 409,
      code: 'email_taken',
      message: 'An account with this email already exists.',
    })
    expect((await findSession(db, guest.token))?.user.kind).toBe('guest')
  })

  it('gives one account when two guests sign up with one email at once', async () => {
    const email = newEmail()
    const [first, second] = await Promise.all([ensureSession(db, {}), ensureSession(db, {})])

    const results = await Promise.allSettled([
      signUp(db, { token: first.token, email, password: PASSWORD }),
      signUp(db, { token: second.token, email, password: PASSWORD }),
    ])

    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    const rejected = results.find((result) => result.status === 'rejected')
    expect(rejected?.reason).toMatchObject({ status: 409, code: 'email_taken' })
  })

  it('needs a session', async () => {
    await expect(
      signUp(db, { token: undefined, email: newEmail(), password: PASSWORD }),
    ).rejects.toMatchObject({ status: 401, code: 'no_session' })
    await expect(
      signUp(db, { token: 'unknown', email: newEmail(), password: PASSWORD }),
    ).rejects.toMatchObject({ status: 401, code: 'no_session' })
  })

  it('never deletes a member as inactive', async () => {
    const member = await createMember(db, { email: newEmail() })
    const now = new Date()
    await db
      .update(users)
      .set({ lastSeenAt: new Date(now.getTime() - 30 * DAY) })
      .where(eq(users.id, member.userId))

    await deleteInactiveGuests(db, now)

    expect(await userExists(member.userId)).toBe(true)
  })
})

describe('signIn', () => {
  it('opens the account from a new browser', async () => {
    const email = newEmail()
    const member = await createMember(db, { email })

    const result = await signIn(db, { token: undefined, email, password: PASSWORD })

    expect(result.user).toEqual({ id: member.userId, kind: 'member', email })
    expect((await findSession(db, result.token))?.user.id).toBe(member.userId)
  })

  it('says the same thing for an unknown email and a wrong password', async () => {
    const email = newEmail()
    await createMember(db, { email })
    const refusal = {
      status: 401,
      code: 'invalid_credentials',
      message: 'Email or password is incorrect.',
    }

    await expect(
      signIn(db, { token: undefined, email: newEmail(), password: PASSWORD }),
    ).rejects.toMatchObject(refusal)
    await expect(
      signIn(db, { token: undefined, email, password: 'wrong horse' }),
    ).rejects.toMatchObject(refusal)
  })

  it('deletes the guest of this browser and leaves the account alone', async () => {
    const email = newEmail()
    const member = await createMember(db, { email, withDemo: true })
    const memberCategories = await categoryCount(member.userId)
    const guest = await ensureSession(db, {})
    expect(await categoryCount(guest.user.id)).toBeGreaterThan(0)

    await signIn(db, { token: guest.token, email, password: PASSWORD })

    expect(await userExists(guest.user.id)).toBe(false)
    expect(await categoryCount(guest.user.id)).toBe(0)
    expect(await findSession(db, guest.token)).toBeNull()
    expect(await categoryCount(member.userId)).toBe(memberCategories)
  })

  it('only ends the session when the browser held another member', async () => {
    const email = newEmail()
    await createMember(db, { email })
    const other = await createMember(db, { email: newEmail() })

    await signIn(db, { token: other.token, email, password: PASSWORD })

    expect(await userExists(other.userId)).toBe(true)
    expect(await findSession(db, other.token)).toBeNull()
  })

  it('stops after 5 failures for one email', async () => {
    const email = newEmail()
    await createMember(db, { email })
    const now = new Date()
    for (let i = 0; i < 5; i++) {
      await expect(
        signIn(db, { token: undefined, email, password: 'wrong horse', now }),
      ).rejects.toMatchObject({ code: 'invalid_credentials' })
    }

    await expect(
      signIn(db, { token: undefined, email, password: PASSWORD, now }),
    ).rejects.toMatchObject({
      status: 429,
      code: 'too_many_attempts',
      message: 'Too many attempts. Try again in 15 minutes.',
    })
  })

  it('counts failures for an unknown email too', async () => {
    const email = newEmail()
    const now = new Date()
    for (let i = 0; i < 5; i++) {
      await expect(
        signIn(db, { token: undefined, email, password: PASSWORD, now }),
      ).rejects.toMatchObject({ code: 'invalid_credentials' })
    }

    await expect(
      signIn(db, { token: undefined, email, password: PASSWORD, now }),
    ).rejects.toMatchObject({ code: 'too_many_attempts' })
  })

  it('lets the email try again after 15 minutes', async () => {
    const email = newEmail()
    await createMember(db, { email })
    const now = new Date()
    for (let i = 0; i < 5; i++) {
      await signIn(db, { token: undefined, email, password: 'wrong horse', now }).catch(() => {})
    }

    const later = new Date(now.getTime() + ATTEMPT_WINDOW_MS + 1)
    const result = await signIn(db, { token: undefined, email, password: PASSWORD, now: later })

    expect(result.user.email).toBe(email)
  })

  it('starts the count again after a success', async () => {
    const email = newEmail()
    await createMember(db, { email })
    const now = new Date()
    const fail = () =>
      signIn(db, { token: undefined, email, password: 'wrong horse', now }).catch(() => {})
    for (let i = 0; i < 4; i++) await fail()
    await signIn(db, { token: undefined, email, password: PASSWORD, now })
    for (let i = 0; i < 4; i++) await fail()

    const result = await signIn(db, { token: undefined, email, password: PASSWORD, now })

    expect(result.user.email).toBe(email)
  })
})

describe('signOut', () => {
  it('ends the session', async () => {
    const member = await createMember(db, { email: newEmail() })

    await signOut(db, member.token)

    expect(await findSession(db, member.token)).toBeNull()
    expect(await userExists(member.userId)).toBe(true)
  })

  it('does nothing without a session', async () => {
    await expect(signOut(db, undefined)).resolves.toBeUndefined()
  })
})

describe('changePassword', () => {
  it('stores the new password', async () => {
    const email = newEmail()
    const member = await createMember(db, { email })

    await changePassword(db, {
      userId: member.userId,
      token: member.token,
      current: PASSWORD,
      next: 'new horse 2',
    })

    await expect(
      signIn(db, { token: undefined, email, password: 'new horse 2' }),
    ).resolves.toMatchObject({ user: { id: member.userId } })
    await expect(signIn(db, { token: undefined, email, password: PASSWORD })).rejects.toMatchObject(
      { code: 'invalid_credentials' },
    )
  })

  it('ends the other sessions and keeps this one', async () => {
    const email = newEmail()
    const member = await createMember(db, { email })
    const elsewhere = await signIn(db, { token: undefined, email, password: PASSWORD })

    await changePassword(db, {
      userId: member.userId,
      token: member.token,
      current: PASSWORD,
      next: 'new horse 2',
    })

    expect((await findSession(db, member.token))?.user.id).toBe(member.userId)
    expect(await findSession(db, elsewhere.token)).toBeNull()
  })

  it('refuses a wrong current password', async () => {
    const email = newEmail()
    const member = await createMember(db, { email })

    await expect(
      changePassword(db, {
        userId: member.userId,
        token: member.token,
        current: 'wrong horse',
        next: 'new horse 2',
      }),
    ).rejects.toMatchObject({
      status: 401,
      code: 'invalid_credentials',
      message: 'The password is incorrect.',
    })
    await expect(
      signIn(db, { token: undefined, email, password: PASSWORD }),
    ).resolves.toMatchObject({ user: { id: member.userId } })
  })

  it('counts toward the attempt limit', async () => {
    const email = newEmail()
    const member = await createMember(db, { email })
    for (let i = 0; i < 5; i++) {
      await changePassword(db, {
        userId: member.userId,
        token: member.token,
        current: 'wrong horse',
        next: 'new horse 2',
      }).catch(() => {})
    }

    await expect(signIn(db, { token: undefined, email, password: PASSWORD })).rejects.toMatchObject(
      { status: 429, code: 'too_many_attempts' },
    )
  })

  it('refuses a guest', async () => {
    const guest = await ensureSession(db, {})

    await expect(
      changePassword(db, {
        userId: guest.user.id,
        token: guest.token,
        current: PASSWORD,
        next: 'new horse 2',
      }),
    ).rejects.toMatchObject({ status: 403, code: 'not_member' })
  })
})

describe('deleteAccount', () => {
  const rowsOf = async (userId: string) => ({
    users: (await db.select().from(users).where(eq(users.id, userId))).length,
    categories: await categoryCount(userId),
    transactions: (await db.select().from(transactions).where(eq(transactions.userId, userId)))
      .length,
    sessions: (await db.select().from(sessions).where(eq(sessions.userId, userId))).length,
  })

  it('deletes the user with all data and sessions', async () => {
    const email = newEmail()
    const member = await createMember(db, { email, withDemo: true })
    expect((await rowsOf(member.userId)).transactions).toBeGreaterThan(0)

    await deleteAccount(db, { userId: member.userId, password: PASSWORD })

    expect(await rowsOf(member.userId)).toEqual({
      users: 0,
      categories: 0,
      transactions: 0,
      sessions: 0,
    })
    await expect(signIn(db, { token: undefined, email, password: PASSWORD })).rejects.toMatchObject(
      { code: 'invalid_credentials' },
    )
  })

  it('keeps everything on a wrong password', async () => {
    const member = await createMember(db, { email: newEmail(), withDemo: true })
    const before = await rowsOf(member.userId)

    await expect(
      deleteAccount(db, { userId: member.userId, password: 'wrong horse' }),
    ).rejects.toMatchObject({
      status: 401,
      code: 'invalid_credentials',
      message: 'The password is incorrect.',
    })
    expect(await rowsOf(member.userId)).toEqual(before)
  })

  it('refuses a guest', async () => {
    const guest = await ensureSession(db, {})

    await expect(
      deleteAccount(db, { userId: guest.user.id, password: PASSWORD }),
    ).rejects.toMatchObject({ status: 403, code: 'not_member' })
  })
})
