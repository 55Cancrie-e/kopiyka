import type { Hono } from 'hono'
import { signInSchema, signUpSchema } from '@contract/auth'
import type { AppEnv } from '../http/env'
import { readBody } from '../http/errors'
import { clearSessionCookie, readSessionToken, setSessionCookie } from '../http/session'
import { signIn, signOut, signUp } from '../services/accounts'

/**
 * `/auth`: sign up (the current guest becomes a member), sign in and sign out. Sign-up and sign-in
 * answer the session user and replace the cookie with a new token.
 */
export function authRoutes(router: Hono<AppEnv>) {
  return router
    .post('/sign-up', async (c) => {
      const input = await readBody(c, signUpSchema)
      const session = await signUp(c.get('db'), { token: readSessionToken(c), ...input })
      setSessionCookie(c, session.token, session.expiresAt)
      return c.json({ user: session.user })
    })
    .post('/sign-in', async (c) => {
      const input = await readBody(c, signInSchema)
      const session = await signIn(c.get('db'), { token: readSessionToken(c), ...input })
      setSessionCookie(c, session.token, session.expiresAt)
      return c.json({ user: session.user })
    })
    .post('/sign-out', async (c) => {
      await signOut(c.get('db'), readSessionToken(c))
      clearSessionCookie(c)
      return c.body(null, 204)
    })
}
