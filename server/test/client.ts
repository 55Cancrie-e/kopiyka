import type { Hono } from 'hono'

type App = Pick<Hono, 'request'>

/** A fresh guest on `app`: their user and a `call` helper that sends their session cookie. */
export async function asGuest(app: App) {
  const response = await app.request('/api/session', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{}',
  })
  const cookie = response.headers.get('set-cookie')!.split(';')[0]!
  const { user } = (await response.json()) as { user: { id: string } }

  const call = async (method: string, path: string, body?: unknown) => {
    const res = await app.request(path, {
      method,
      headers: { cookie, 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const text = await res.text()
    return { status: res.status, body: text ? JSON.parse(text) : null, headers: res.headers }
  }
  return { user, cookie, call }
}
