import { inspect } from 'node:util'
import { DrizzleQueryError } from 'drizzle-orm/errors'
import { Hono } from 'hono'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { handleError } from './errors'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('handleError', () => {
  it('logs a failed query without its parameters', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const app = new Hono()
    app.onError(handleError)
    app.get('/', () => {
      throw new DrizzleQueryError(
        'update "users" set "email" = $1, "password_hash" = $2',
        ['ann@example.com', 'scrypt$32768$8$1$salt$secret-hash'],
        new Error('Connection terminated unexpectedly'),
      )
    })

    const response = await app.request('/')

    expect(response.status).toBe(500)
    const logged = inspect(log.mock.calls, { depth: 5 })
    expect(logged).toContain('Connection terminated unexpectedly')
    expect(logged).toContain('update "users"')
    expect(logged).not.toContain('secret-hash')
    expect(logged).not.toContain('ann@example.com')
  })
})
