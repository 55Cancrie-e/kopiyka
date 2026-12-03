import { beforeAll, describe, expect, it } from 'vitest'
import { createApp } from '../app'
import { asVisitor } from '../test/client'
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

describe('the language of a new workspace', () => {
  const names = async (call: ReturnType<typeof asVisitor>['call']) =>
    ((await call('GET', '/api/categories')).body as { name: string }[]).map((c) => c.name)

  it('seeds a new guest in the language the browser sends', async () => {
    const ukrainian = asVisitor(app)
    await ukrainian.call('POST', '/api/session', { language: 'uk' })
    expect(await names(ukrainian.call)).toContain('Продукти')

    const english = asVisitor(app)
    await english.call('POST', '/api/session', {})
    expect(await names(english.call)).toContain('Groceries')
  })

  it('rejects a language the app is not written in', async () => {
    const visitor = asVisitor(app)
    expect((await visitor.call('POST', '/api/session', { language: 'ru' })).status).toBe(400)
  })

  it('leaves an existing workspace as it is', async () => {
    const visitor = asVisitor(app)
    await visitor.call('POST', '/api/session', {})
    await visitor.call('POST', '/api/session', { language: 'uk' })
    expect(await names(visitor.call)).toContain('Groceries')
  })

  it('resets to Ukrainian default categories', async () => {
    const visitor = asVisitor(app)
    await visitor.call('POST', '/api/session', {})
    const reset = await visitor.call('POST', '/api/data/reset', { withDemo: false, language: 'uk' })

    expect(reset.status).toBe(204)
    expect(await names(visitor.call)).toContain('Продукти')
    expect((await visitor.call('GET', '/api/transactions')).body.total).toBe(0)
  })

  it('rejects an unknown language on reset', async () => {
    const visitor = asVisitor(app)
    await visitor.call('POST', '/api/session', {})
    const reset = await visitor.call('POST', '/api/data/reset', { withDemo: false, language: 'ru' })
    expect(reset.status).toBe(400)
  })
})
