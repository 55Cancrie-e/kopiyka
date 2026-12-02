import { describe, expect, it } from 'vitest'
import { app } from './app'

describe('API', () => {
  it('answers unknown API paths with a JSON 404', async () => {
    const response = await app.request('/api/nope')

    expect(response.status).toBe(404)
    expect(await response.json()).toMatchObject({ error: { code: 'not_found' } })
  })
})
