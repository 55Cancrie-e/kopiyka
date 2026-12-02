import { beforeAll, describe, expect, it } from 'vitest'
import { createApp } from '../app'
import { asGuest } from '../test/client'
import { createTestDb } from '../test/db'

let app: ReturnType<typeof createApp>

beforeAll(async () => {
  const db = await createTestDb()
  app = createApp(async () => db)
})

describe('cross-site requests', () => {
  it('refuses a form post to /session from another site', async () => {
    const response = await app.request('/api/session', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: 'today=2026-12-02',
    })

    expect(response.status).toBe(400)
    expect(response.headers.get('set-cookie')).toBeNull()
  })

  it('refuses requests the browser marks as cross-site', async () => {
    const response = await app.request('/api/session', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'sec-fetch-site': 'cross-site' },
      body: '{}',
    })

    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({ error: { code: 'forbidden' } })
    expect(response.headers.get('set-cookie')).toBeNull()
  })

  it('refuses a cross-site sign-in', async () => {
    const response = await app.request('/api/auth/sign-in', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'sec-fetch-site': 'cross-site' },
      body: JSON.stringify({ email: 'ann@example.com', password: 'correct horse' }),
    })

    expect(response.status).toBe(403)
    expect(response.headers.get('set-cookie')).toBeNull()
  })

  it('refuses a JSON body sent as text/plain', async () => {
    const { cookie, call } = await asGuest(app)
    const before = (await call('GET', '/api/transactions')).body.total

    const response = await app.request('/api/data/reset', {
      method: 'POST',
      headers: { cookie, 'content-type': 'text/plain' },
      body: JSON.stringify({ withDemo: false }),
    })

    expect(response.status).toBe(400)
    expect((await call('GET', '/api/transactions')).body.total).toBe(before)
  })
})
