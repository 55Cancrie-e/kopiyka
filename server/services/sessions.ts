import { createHash, randomBytes } from 'node:crypto'
import { and, eq, inArray, lt, ne } from 'drizzle-orm'
import { fromIsoDate, isValidIsoDate } from '@contract/dates'
import type { Language } from '@contract/languages'
import type { Db } from '../db/client'
import { categories, sessions, transactions, users } from '../db/schema'
import { seedWorkspace } from '../db/seed'

const DAY = 24 * 60 * 60 * 1000
/** How long a session cookie lives. */
export const SESSION_TTL_MS = 30 * DAY
/** A session closer than this to expiring is extended on use. */
const RENEW_BELOW_MS = 15 * DAY
/** Guests not seen for this long are deleted with their data. */
const GUEST_TTL_MS = 14 * DAY
/** `last_seen_at` is written at most this often per user. */
const TOUCH_EVERY_MS = 60 * 60 * 1000

export interface SessionUser {
  id: string
  kind: 'guest' | 'member'
  /** The account's email; null for a guest. */
  email: string | null
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

/**
 * The user behind a cookie token, or null when the token is unknown or expired (an expired
 * session is deleted). Extends sessions with under 15 days left and records the visit.
 */
export async function findSession(
  db: Db,
  token: string,
  now = new Date(),
): Promise<{ user: SessionUser; expiresAt: Date; renewed: boolean } | null> {
  const id = hashToken(token)
  const [row] = await db
    .select({ session: sessions, user: users })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(eq(sessions.id, id))
  if (!row) return null

  if (row.session.expiresAt.getTime() <= now.getTime()) {
    await db.delete(sessions).where(eq(sessions.id, id))
    return null
  }

  let expiresAt = row.session.expiresAt
  const renewed = expiresAt.getTime() - now.getTime() < RENEW_BELOW_MS
  if (renewed) {
    expiresAt = new Date(now.getTime() + SESSION_TTL_MS)
    await db.update(sessions).set({ expiresAt }).where(eq(sessions.id, id))
  }
  if (now.getTime() - row.user.lastSeenAt.getTime() >= TOUCH_EVERY_MS) {
    await db.update(users).set({ lastSeenAt: now }).where(eq(users.id, row.user.id))
  }

  return {
    user: { id: row.user.id, kind: row.user.kind, email: row.user.email },
    expiresAt,
    renewed,
  }
}

/**
 * The visitor's session: the existing one when `token` is valid, otherwise a new guest with the
 * demo data and a fresh token. `clientToday` is the visitor's local date, used for the demo data
 * when it is within a day of the server's date, and `language` the one its names and notes are
 * in. `cookieChanged` says the cookie must be (re)sent.
 */
export async function ensureSession(
  db: Db,
  {
    token,
    clientToday,
    language,
    now = new Date(),
  }: { token?: string; clientToday?: string; language?: Language; now?: Date },
): Promise<{
  user: SessionUser
  token: string
  expiresAt: Date
  isNew: boolean
  cookieChanged: boolean
}> {
  if (token) {
    const found = await findSession(db, token, now)
    if (found) {
      return { ...found, token, isNew: false, cookieChanged: found.renewed }
    }
  }

  await deleteInactiveGuests(db, now)

  const today = seedDate(clientToday, now)
  const { user, session } = await db.transaction(async (tx) => {
    const [created] = await tx.insert(users).values({ createdAt: now, lastSeenAt: now }).returning()
    await seedWorkspace(tx, created!.id, { today, withDemo: true, language })
    return { user: created!, session: await createSession(tx, created!.id, now) }
  })

  return {
    user: { id: user.id, kind: user.kind, email: user.email },
    ...session,
    isNew: true,
    cookieChanged: true,
  }
}

/** A new session for `userId`: a random token for the cookie, only its hash in the database. */
export async function createSession(
  db: Pick<Db, 'insert'>,
  userId: string,
  now: Date,
): Promise<{ token: string; expiresAt: Date }> {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS)
  await db.insert(sessions).values({ id: hashToken(token), userId, expiresAt })
  return { token, expiresAt }
}

/** Ends the session behind `token`, if there is one. */
export async function deleteSession(db: Pick<Db, 'delete'>, token: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.id, hashToken(token)))
}

/** Ends every session of `userId` except the one behind `keepToken`. */
export async function deleteOtherSessions(
  db: Pick<Db, 'delete'>,
  userId: string,
  keepToken: string,
): Promise<void> {
  await db
    .delete(sessions)
    .where(and(eq(sessions.userId, userId), ne(sessions.id, hashToken(keepToken))))
}

/** The client's date when it is believable (within a day of now), else the server's. */
function seedDate(clientToday: string | undefined, now: Date): Date {
  if (clientToday && isValidIsoDate(clientToday)) {
    const client = fromIsoDate(clientToday)
    if (Math.abs(client.getTime() - now.getTime()) <= 1.5 * DAY) return client
  }
  return now
}

/** Deletes up to `limit` guests not seen for 14 days; their data goes with them. */
export async function deleteInactiveGuests(db: Db, now: Date, limit = 100): Promise<number> {
  const stale = await db
    .select({ id: users.id })
    .from(users)
    .where(
      and(eq(users.kind, 'guest'), lt(users.lastSeenAt, new Date(now.getTime() - GUEST_TTL_MS))),
    )
    .limit(limit)
  if (stale.length === 0) return 0
  // Checked again on delete: a guest may have signed up since the select.
  await db.delete(users).where(
    and(
      eq(users.kind, 'guest'),
      inArray(
        users.id,
        stale.map((row) => row.id),
      ),
    ),
  )
  return stale.length
}

/**
 * Replaces a user's data: the default categories only, or the demo data as well. `today` is the
 * visitor's local date for the demo, falling back to the server's; `language` names it all.
 */
export async function resetUserData(
  db: Db,
  userId: string,
  {
    withDemo,
    today,
    language,
    now = new Date(),
  }: { withDemo: boolean; today?: string; language?: Language; now?: Date },
): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.delete(transactions).where(eq(transactions.userId, userId))
    await tx.delete(categories).where(eq(categories.userId, userId))
    await seedWorkspace(tx, userId, { today: seedDate(today, now), withDemo, language })
  })
}
