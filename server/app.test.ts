import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '@contract/errors'
import { app, createApp } from './app'
import type { Db } from './db/client'
import { createTestDb } from './test/db'

describe('API', () => {
  it('answers unknown API paths with a JSON 404', async () => {
    const response = await app.request('/api/nope')

    expect(response.status).toBe(404)
    expect(await response.json()).toMatchObject({ error: { code: 'not_found' } })
  })
})

describe('error handling', () => {
  it('hides internal errors', async () => {
    const { createApp } = await import('./app')
    const broken = createApp(async () => {
      throw new Error('connection refused at 10.0.0.5')
    })
    const response = await broken.request('/api/session', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    })
    const body = (await response.json()) as { error: { code: string } }

    expect(response.status).toBe(500)
    expect(body.error.code).toBe('internal_error')
    expect(JSON.stringify(body)).not.toMatch(/10\.0\.0\.5/)
  })
})

describe('GET /api/health', () => {
  const health = async (getDatabase: () => Promise<Db>) => {
    const response = await createApp(getDatabase).request('/api/health')
    return { status: response.status, body: await response.json() }
  }

  it('reports a database that answers', async () => {
    const db = await createTestDb()

    expect(await health(async () => db)).toEqual({
      status: 200,
      body: { ok: true, database: 'reachable' },
    })
  })

  it('reports a database that cannot be reached', async () => {
    const result = await health(async () => {
      throw new Error('password authentication failed')
    })

    expect(result).toEqual({ status: 503, body: { ok: false, database: 'unreachable' } })
  })

  it('reports a database that is not set up', async () => {
    const result = await health(async () => {
      throw new ApiError(503, 'database_not_configured', 'The database is not set up yet.')
    })

    expect(result).toEqual({ status: 503, body: { ok: false, database: 'not-configured' } })
  })

  it('gives up on a database that does not answer within 5 seconds', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      const silent = { execute: () => new Promise(() => {}) } as unknown as Db
      const pending = health(async () => silent)
      await vi.advanceTimersByTimeAsync(5_000)

      expect(await pending).toEqual({ status: 503, body: { ok: false, database: 'unreachable' } })
    } finally {
      vi.useRealTimers()
    }
  })
})
