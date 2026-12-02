import type { Hono } from 'hono'
import { z } from 'zod'
import type { AppEnv } from '../http/env'
import { validate } from '../http/errors'
import { monthlyTrend, monthSummary } from '../services/stats'

const trendQuery = z.object({
  end: z.string(),
  count: z.coerce.number().int().min(1).max(24).default(6),
})

/** `/stats`: one month's summary and the income / expense trend. */
export function statsRoutes(router: Hono<AppEnv>) {
  return router
    .get('/month', async (c) =>
      c.json(await monthSummary(c.get('db'), c.get('userId'), c.req.query('month') ?? '')),
    )
    .get('/trend', async (c) => {
      const { end, count } = validate(trendQuery, c.req.query())
      return c.json(await monthlyTrend(c.get('db'), c.get('userId'), end, count))
    })
}
