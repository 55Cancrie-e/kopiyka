import type { Hono } from 'hono'
import { changePasswordSchema, deleteAccountSchema } from '@contract/auth'
import type { AppEnv } from '../http/env'
import { readBody } from '../http/errors'
import { clearSessionCookie, readSessionToken } from '../http/session'
import { changePassword, deleteAccount } from '../services/accounts'

/** `/account`: a member's password and the account itself. Both check the password first. */
export function accountRoutes(router: Hono<AppEnv>) {
  return router
    .put('/password', async (c) => {
      const input = await readBody(c, changePasswordSchema)
      await changePassword(c.get('db'), {
        userId: c.get('userId'),
        // requireSession has already checked the cookie.
        token: readSessionToken(c)!,
        ...input,
      })
      return c.body(null, 204)
    })
    .delete('/', async (c) => {
      const input = await readBody(c, deleteAccountSchema)
      await deleteAccount(c.get('db'), { userId: c.get('userId'), ...input })
      clearSessionCookie(c)
      return c.body(null, 204)
    })
}
