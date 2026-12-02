import { beforeAll, describe, expect, it } from 'vitest'
import { createApp } from '../app'
import { createTestDb } from '../test/db'

let app: ReturnType<typeof createApp>

beforeAll(async () => {
  const db = await createTestDb()
  app = createApp(async () => db)
})

describe('POST /api/session', () => {
  it('sets a session cookie with the right flags', async () => {
    const response = await app.request('/api/session', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ today: '2026-12-02' }),
    })
    const cookie = response.headers.get('set-cookie') ?? ''

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ user: { kind: 'guest' } })
    expect(cookie).toMatch(/^kopiyka_session=[\w-]{43};/)
    expect(cookie).toMatch(/HttpOnly/)
    expect(cookie).toMatch(/SameSite=Lax/)
    expect(cookie).toMatch(/Path=\/api/)
    expect(cookie).toMatch(/Max-Age=2592000/)
  })

  it('keeps the same guest when the cookie is sent back', async () => {
    const json = { 'content-type': 'application/json' }
    const first = await app.request('/api/session', { method: 'POST', headers: json, body: '{}' })
    const cookie = first.headers.get('set-cookie')!.split(';')[0]!
    const again = await app.request('/api/session', {
      method: 'POST',
      headers: { ...json, cookie },
      body: '{}',
    })

    const userOf = async (r: Response) => ((await r.json()) as { user: { id: string } }).user.id
    expect(await userOf(again)).toBe(await userOf(first))
    expect(again.headers.get('set-cookie')).toBeNull()
  })
})

describe('session guard', () => {
  it('answers no_session without a cookie', async () => {
    const response = await app.request('/api/categories')
    expect(response.status).toBe(401)
    expect(await response.json()).toMatchObject({ error: { code: 'no_session' } })
  })

  it('leaves the health check open', async () => {
    expect((await app.request('/api/health')).status).toBe(200)
  })
})
