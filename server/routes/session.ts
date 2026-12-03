import type { Hono } from 'hono'
import { LANGUAGES } from '@contract/languages'
import { z } from 'zod'
import type { AppEnv } from '../http/env'
import { validate } from '../http/errors'
import { readSessionToken, setSessionCookie } from '../http/session'
import { ensureSession } from '../services/sessions'

const bodySchema = z
  .object({ today: z.string().optional(), language: z.enum(LANGUAGES).optional() })
  .default({})

/** `POST /session`: the visitor's session, starting a guest workspace when there is none. */
export function sessionRoutes(router: Hono<AppEnv>) {
  return router.post('/', async (c) => {
    const body = validate(bodySchema, await c.req.json().catch(() => undefined))
    const session = await ensureSession(c.get('db'), {
      token: readSessionToken(c),
      clientToday: body.today,
      language: body.language,
    })
    if (session.cookieChanged) setSessionCookie(c, session.token, session.expiresAt)
    return c.json({ user: session.user })
  })
}
