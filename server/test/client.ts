import type { Hono } from 'hono'

type App = Pick<Hono, 'request'>

/**
 * A browser on `app` with no session yet. `call` sends its cookie and keeps whatever cookie the
 * answer sets (a cleared cookie leaves the browser without one), as a real browser would.
 */
export function asVisitor(app: App) {
  let cookie = ''

  const call = async (method: string, path: string, body?: unknown) => {
    const res = await app.request(path, {
      method,
      headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const set = res.headers.get('set-cookie')?.split(';')[0]
    if (set !== undefined) cookie = set.endsWith('=') ? '' : set
    const text = await res.text()
    return { status: res.status, body: text ? JSON.parse(text) : null, headers: res.headers }
  }

  return {
    call,
    get cookie() {
      return cookie
    },
  }
}

/** A fresh guest on `app`: their user and a `call` helper that sends their session cookie. */
export async function asGuest(app: App) {
  const browser = asVisitor(app)
  const { body } = await browser.call('POST', '/api/session', {})
  const user = body.user as { id: string; kind: 'guest' | 'member'; email: string | null }
  return {
    user,
    call: browser.call,
    get cookie() {
      return browser.cookie
    },
  }
}
