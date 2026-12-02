import { eq } from 'drizzle-orm'
import { http } from 'msw'
import { setupServer } from 'msw/node'
import { createApp } from '../../server/app'
import type { Db } from '../../server/db/client'
import { categories, sessions, signInAttempts, transactions, users } from '../../server/db/schema'
import { ensureSession } from '../../server/services/sessions'
import { createTestDb } from '../../server/test/db'
import { createMember } from '../../server/test/users'
import type { Category, Transaction } from '@/shared/api'

let database: Promise<Db> | undefined
const db = () => (database ??= createTestDb())
const app = createApp(db)

/** The test browser's cookie jar: the API's session cookie, sent back on every request. */
const jar = { cookie: '', userId: '' }

/**
 * A fake network for the app's tests: every `/api/*` request goes to the real API, in process,
 * on an in-memory database. Tests can still override single routes with `apiServer.use(...)`.
 */
export const apiServer = setupServer(
  http.all('*/api/*', async ({ request }) => {
    const headers = new Headers(request.headers)
    if (jar.cookie) headers.set('cookie', jar.cookie)
    const hasBody = request.method !== 'GET' && request.method !== 'HEAD'
    const response = await app.fetch(
      new Request(request.url, {
        method: request.method,
        headers,
        body: hasBody ? await request.arrayBuffer() : undefined,
      }),
    )
    const cookie = response.headers.get('set-cookie')
    if (cookie) jar.cookie = cookie.split(';')[0]!
    return response
  }),
)

/** A new guest for the next test, with an empty workspace (no categories, no transactions). */
export async function startEmptyGuest() {
  const session = await ensureSession(await db(), {})
  jar.cookie = `kopiyka_session=${session.token}`
  jar.userId = session.user.id
  await seedForTest({ categories: [], transactions: [] })
}

const MEMBER = { email: 'ann@example.com', password: 'correct horse' }

/**
 * An account that exists while this browser stays as it is. The database lives for the whole
 * test file, so an earlier account with the same email (and its failed attempts) goes first.
 */
export async function createAccount({ email = MEMBER.email, password = MEMBER.password } = {}) {
  const database = await db()
  await database.delete(users).where(eq(users.email, email))
  await database.delete(signInAttempts).where(eq(signInAttempts.emailKey, email))
  return createMember(database, { email, password })
}

/** A member signed in for the next test, with an empty workspace. */
export async function startMember(account: { email?: string; password?: string } = {}) {
  const member = await createAccount(account)
  jar.cookie = `kopiyka_session=${member.token}`
  jar.userId = member.userId
  await seedForTest({ categories: [], transactions: [] })
}

/** Ends every session, as if they had all expired. */
export async function endAllSessions() {
  await (await db()).delete(sessions)
}

/**
 * Replaces the current guest's data with fixtures. Fixture ids (like `food`) become uuids; the
 * returned map turns a fixture id into the id the API uses.
 */
export async function seedForTest({
  categories: categoryRows,
  transactions: transactionRows = [],
}: {
  categories: Category[]
  transactions?: Transaction[]
}): Promise<Map<string, string>> {
  const database = await db()
  const userId = jar.userId
  await database.delete(transactions).where(eq(transactions.userId, userId))
  await database.delete(categories).where(eq(categories.userId, userId))

  const ids = new Map(categoryRows.map((category) => [category.id, crypto.randomUUID()]))
  if (categoryRows.length > 0) {
    await database.insert(categories).values(
      categoryRows.map((category) => ({
        id: ids.get(category.id)!,
        userId,
        name: category.name,
        nameKey: category.name.toLowerCase(),
        type: category.type,
        color: category.color,
        budget: category.budget,
      })),
    )
  }
  if (transactionRows.length > 0) {
    await database.insert(transactions).values(
      transactionRows.map((transaction) => ({
        userId,
        type: transaction.type,
        amount: transaction.amount,
        categoryId: ids.get(transaction.categoryId)!,
        date: transaction.date,
        note: transaction.note,
        noteKey: transaction.note.toLowerCase(),
        createdAt: new Date(transaction.createdAt),
      })),
    )
  }
  return ids
}
