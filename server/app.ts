import { sql } from 'drizzle-orm'
import { Hono } from 'hono'
import { createMiddleware } from 'hono/factory'
import { ApiError } from '@contract/errors'
import { type Health, healthSchema } from '@contract/health'
import { getDb, type Db } from './db/client'
import type { AppEnv } from './http/env'
import { handleError } from './http/errors'
import { sameSiteOnly } from './http/sameSite'
import { requireSession } from './http/session'
import { accountRoutes } from './routes/account'
import { authRoutes } from './routes/auth'
import { categoriesRoutes } from './routes/categories'
import { dataRoutes } from './routes/data'
import { sessionRoutes } from './routes/session'
import { statsRoutes } from './routes/stats'
import { transactionsRoutes } from './routes/transactions'

/**
 * The API under `/api`. `getDatabase` is injectable so tests run the real routes on an
 * in-memory database. Every route except `/health`, `/session` and `/auth/*` needs a session.
 */
export function createApp(getDatabase: () => Promise<Db> = getDb) {
  const withDb = createMiddleware<AppEnv>(async (c, next) => {
    c.set('db', await getDatabase())
    await next()
  })
  const open = () => new Hono<AppEnv>().use('*', withDb)
  const guarded = () => open().use('*', requireSession)

  const app = new Hono<AppEnv>().basePath('/api')
  app.onError(handleError)
  app.use('*', sameSiteOnly)
  app.notFound((c) =>
    c.json({ error: { code: 'not_found', message: `No API route for ${c.req.path}.` } }, 404),
  )

  app.get('/health', async (c) => {
    const database = await checkDatabase(getDatabase)
    const body: Health = healthSchema.parse({ ok: database === 'reachable', database })
    return c.json(body, body.ok ? 200 : 503)
  })

  app.route('/session', sessionRoutes(open()))
  app.route('/auth', authRoutes(open()))
  app.route('/account', accountRoutes(guarded()))
  app.route('/categories', categoriesRoutes(guarded()))
  app.route('/transactions', transactionsRoutes(guarded()))
  app.route('/stats', statsRoutes(guarded()))
  app.route('/data', dataRoutes(guarded()))
  return app
}

/** Opens the database and runs `select 1`, giving up after five seconds. */
async function checkDatabase(getDatabase: () => Promise<Db>): Promise<Health['database']> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('timed out')), 5_000)
  })
  try {
    await Promise.race([getDatabase().then((db) => db.execute(sql`select 1`)), timeout])
    return 'reachable'
  } catch (error) {
    if (error instanceof ApiError && error.code === 'database_not_configured') {
      return 'not-configured'
    }
    return 'unreachable'
  } finally {
    clearTimeout(timer)
  }
}

/** The app as deployed: the real database. */
export const app = createApp()
