import type { Context } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { createMiddleware } from 'hono/factory'
import { noSession } from '../lib/errors'
import { findSession } from '../services/sessions'
import type { AppEnv } from './env'

export const SESSION_COOKIE = 'kopiyka_session'

/** The session token from the request's cookie, if any. */
export const readSessionToken = (c: Context) => getCookie(c, SESSION_COOKIE)

/**
 * Sends the session cookie. `Secure` comes from the environment, never from the request URL,
 * because Vercel's proxy shows the function an `http://` address.
 */
export function setSessionCookie(c: Context, token: string, expiresAt: Date) {
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'Lax',
    path: '/api',
    secure: process.env.NODE_ENV === 'production',
    maxAge: Math.ceil((expiresAt.getTime() - Date.now()) / 1000),
  })
}

/** Tells the browser to drop the session cookie (same path and flags it was set with). */
export function clearSessionCookie(c: Context) {
  deleteCookie(c, SESSION_COOKIE, { path: '/api', secure: process.env.NODE_ENV === 'production' })
}

/** Lets a request through only with a valid session, and puts the user's id on the context. */
export const requireSession = createMiddleware<AppEnv>(async (c, next) => {
  const token = readSessionToken(c)
  const found = token ? await findSession(c.get('db'), token) : null
  if (!token || !found) throw noSession()
  if (found.renewed) setSessionCookie(c, token, found.expiresAt)
  c.set('userId', found.user.id)
  await next()
})
