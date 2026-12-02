import { Hono } from 'hono'
import { createMiddleware } from 'hono/factory'
import { type Health, healthSchema } from '@contract/health'
import { getDb, type Db } from './db/client'
import type { AppEnv } from './http/env'
import { handleError } from './http/errors'
import { sameSiteOnly } from './http/sameSite'
import { requireSession } from './http/session'
import { categoriesRoutes } from './routes/categories'
import { dataRoutes } from './routes/data'
import { sessionRoutes } from './routes/session'
import { statsRoutes } from './routes/stats'
import { transactionsRoutes } from './routes/transactions'

/**
 * The API under `/api`. `getDatabase` is injectable so tests run the real routes on an
 * in-memory database. Every route except `/health` and `/session` needs a session.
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

  app.get('/health', (c) => {
    const body: Health = healthSchema.parse({
      ok: true,
      runtime: `node ${process.version}`,
      database: process.env.DATABASE_URL ? 'reachable' : 'not-configured',
    })
    return c.json(body)
  })

  app.route('/session', sessionRoutes(open()))
  app.route('/categories', categoriesRoutes(guarded()))
  app.route('/transactions', transactionsRoutes(guarded()))
  app.route('/stats', statsRoutes(guarded()))
  app.route('/data', dataRoutes(guarded()))
  return app
}

/** The app as deployed: the real database. */
export const app = createApp()
