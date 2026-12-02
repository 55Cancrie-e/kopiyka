import { describe, expect, it } from 'vitest'
import { app } from './app'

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
