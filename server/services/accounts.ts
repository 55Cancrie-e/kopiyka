import { randomUUID } from 'node:crypto'
import { and, count, eq, gt, lt } from 'drizzle-orm'
import { ApiError } from '@contract/errors'
import type { Db } from '../db/client'
import { signInAttempts, users } from '../db/schema'
import { noSession, postgresCode, UNIQUE_VIOLATION } from '../lib/errors'
import { hashPassword, verifyPassword } from '../lib/passwords'
import {
  createSession,
  deleteOtherSessions,
  deleteSession,
  findSession,
  type SessionUser,
} from './sessions'

/** Failed password checks allowed per email within the window. */
export const ATTEMPT_LIMIT = 5
export const ATTEMPT_WINDOW_MS = 15 * 60 * 1000

/** A new session for an account: the user and the cookie token. */
export interface SignedIn {
  user: SessionUser
  token: string
  expiresAt: Date
}

/** Checked against when the email has no account, so the answer takes as long as a real check. */
let dummyHash: Promise<string> | undefined

/**
 * Checks a password for `emailKey` under the attempt limit. Throws 429 once the email has 5
 * failures in 15 minutes, and 401 with `message` for a wrong password or a missing account
 * (`storedHash` null). A success forgets the email's failures.
 */
export async function checkPassword(
  db: Db,
  {
    emailKey,
    storedHash,
    password,
    now,
    message,
  }: { emailKey: string; storedHash: string | null; password: string; now: Date; message: string },
): Promise<void> {
  const windowStart = new Date(now.getTime() - ATTEMPT_WINDOW_MS)
  await db.delete(signInAttempts).where(lt(signInAttempts.attemptedAt, windowStart))
  const [recent] = await db
    .select({ failures: count() })
    .from(signInAttempts)
    .where(and(eq(signInAttempts.emailKey, emailKey), gt(signInAttempts.attemptedAt, windowStart)))
  if (recent!.failures >= ATTEMPT_LIMIT) {
    throw new ApiError(429, 'too_many_attempts', 'Too many attempts. Try again in 15 minutes.')
  }

  const matches = await verifyPassword(
    password,
    storedHash ?? (await (dummyHash ??= hashPassword(randomUUID()))),
  )
  if (!storedHash || !matches) {
    await db.insert(signInAttempts).values({ emailKey, attemptedAt: now })
    throw new ApiError(401, 'invalid_credentials', message)
  }
  await db.delete(signInAttempts).where(eq(signInAttempts.emailKey, emailKey))
}

/**
 * Turns the session's guest into a member with `email` (already normalised) and `password`, then
 * replaces the session token. The guest's data stays and becomes the account's.
 */
export async function signUp(
  db: Db,
  {
    token,
    email,
    password,
    now = new Date(),
  }: { token: string | undefined; email: string; password: string; now?: Date },
): Promise<SignedIn> {
  const found = token ? await findSession(db, token, now) : null
  if (!token || !found) throw noSession()
  if (found.user.kind === 'member') throw alreadyMember()

  const passwordHash = await hashPassword(password)
  const session = await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(users)
      .set({ kind: 'member', email, passwordHash })
      .where(and(eq(users.id, found.user.id), eq(users.kind, 'guest')))
      .returning({ id: users.id })
      .catch((error: unknown) => {
        if (postgresCode(error) === UNIQUE_VIOLATION) {
          throw new ApiError(409, 'email_taken', 'An account with this email already exists.')
        }
        throw error
      })
    // Another tab finished signing up first.
    if (!updated) throw alreadyMember()
    await deleteSession(tx, token)
    return createSession(tx, found.user.id, now)
  })
  return { user: { id: found.user.id, kind: 'member', email }, ...session }
}

/**
 * Opens the account with `email` and `password` in this browser. A guest the browser held is
 * deleted with its data; another member's session there is only ended.
 */
export async function signIn(
  db: Db,
  {
    token,
    email,
    password,
    now = new Date(),
  }: { token: string | undefined; email: string; password: string; now?: Date },
): Promise<SignedIn> {
  const [account] = await db.select().from(users).where(eq(users.email, email))
  await checkPassword(db, {
    emailKey: email,
    storedHash: account?.passwordHash ?? null,
    password,
    now,
    message: 'Email or password is incorrect.',
  })
  const member = account! // checkPassword refuses a missing account
  const current = token ? await findSession(db, token, now) : null

  const session = await db.transaction(async (tx) => {
    if (token && current) {
      await deleteSession(tx, token)
      // Still a guest at this moment: another tab may have just turned it into an account.
      if (current.user.kind === 'guest') {
        await tx.delete(users).where(and(eq(users.id, current.user.id), eq(users.kind, 'guest')))
      }
    }
    return createSession(tx, member.id, now)
  })
  return { user: { id: member.id, kind: 'member', email: member.email }, ...session }
}

/** Ends the session behind `token`, if any. */
export async function signOut(db: Db, token: string | undefined): Promise<void> {
  if (token) await deleteSession(db, token)
}

/**
 * Replaces a member's password after checking the current one, and ends the account's other
 * sessions; the session behind `token` stays.
 */
export async function changePassword(
  db: Db,
  {
    userId,
    token,
    current,
    next,
    now = new Date(),
  }: { userId: string; token: string; current: string; next: string; now?: Date },
): Promise<void> {
  await checkMemberPassword(db, userId, current, now)
  const passwordHash = await hashPassword(next)
  await db.update(users).set({ passwordHash }).where(eq(users.id, userId))
  await deleteOtherSessions(db, userId, token)
}

/** Deletes a member after checking the password. Data and sessions go with the user. */
export async function deleteAccount(
  db: Db,
  { userId, password, now = new Date() }: { userId: string; password: string; now?: Date },
): Promise<void> {
  await checkMemberPassword(db, userId, password, now)
  await db.delete(users).where(eq(users.id, userId))
}

/** The password check behind account changes: members only, under the same attempt limit. */
async function checkMemberPassword(db: Db, userId: string, password: string, now: Date) {
  const [user] = await db.select().from(users).where(eq(users.id, userId))
  if (user?.kind !== 'member' || !user.email) {
    throw new ApiError(403, 'not_member', 'Create an account first.')
  }
  await checkPassword(db, {
    emailKey: user.email,
    storedHash: user.passwordHash,
    password,
    now,
    message: 'The password is incorrect.',
  })
}

const alreadyMember = () =>
  new ApiError(409, 'already_member', "You're already signed in to an account.")
