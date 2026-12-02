import { Hono } from 'hono'
import { type Health, healthSchema } from '@contract/health'

/** The API. Every route lives under /api, the same path the site calls in dev and on Vercel. */
export const app = new Hono().basePath('/api')

app.get('/health', (c) => {
  const body: Health = healthSchema.parse({
    ok: true,
    runtime: `node ${process.version}`,
    database: process.env.DATABASE_URL ? 'reachable' : 'not-configured',
  })
  return c.json(body)
})

app.notFound((c) =>
  c.json({ error: { code: 'not_found', message: `No API route for ${c.req.path}.` } }, 404),
)
