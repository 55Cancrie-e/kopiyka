import type { Hono } from 'hono'
import { LANGUAGES } from '@contract/languages'
import { z } from 'zod'
import type { AppEnv } from '../http/env'
import { readBody } from '../http/errors'
import { resetUserData } from '../services/sessions'

const resetSchema = z.object({
  withDemo: z.boolean(),
  today: z.string().optional(),
  language: z.enum(LANGUAGES).optional(),
})

/** `POST /data/reset`: replaces the user's data with defaults or fresh demo data. */
export function dataRoutes(router: Hono<AppEnv>) {
  return router.post('/reset', async (c) => {
    const { withDemo, today, language } = await readBody(c, resetSchema)
    await resetUserData(c.get('db'), c.get('userId'), { withDemo, today, language })
    return c.body(null, 204)
  })
}
