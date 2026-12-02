import { beforeAll, describe, expect, it } from 'vitest'
import { createApp } from '../app'
import { asGuest } from '../test/client'
import { createTestDb } from '../test/db'

let app: ReturnType<typeof createApp>

beforeAll(async () => {
  const db = await createTestDb()
  app = createApp(async () => db)
})

describe('user isolation', () => {
  it('isolates every route by user', async () => {
    const owner = await asGuest(app)
    const stranger = await asGuest(app)
    const category = await owner.call('POST', '/api/categories', {
      name: 'Secret',
      type: 'expense',
      color: '#2f7d5b',
      budget: null,
    })
    const input = {
      type: 'expense',
      amount: 777,
      categoryId: category.body.id,
      date: '2026-11-15',
      note: 'secret note',
    }
    const transaction = await owner.call('POST', '/api/transactions', input)
    const strangerCategory = (await stranger.call('GET', '/api/categories')).body[0]

    const attempts = [
      stranger.call('PUT', `/api/categories/${category.body.id}`, {
        name: 'Mine',
        type: 'expense',
        color: '#2f7d5b',
        budget: null,
      }),
      stranger.call('DELETE', `/api/categories/${category.body.id}`),
      stranger.call('PUT', `/api/transactions/${transaction.body.id}`, {
        ...input,
        categoryId: strangerCategory.id,
        type: strangerCategory.type,
      }),
      stranger.call('DELETE', `/api/transactions/${transaction.body.id}`),
    ]
    for (const attempt of await Promise.all(attempts)) {
      expect(attempt.status).toBe(404)
    }

    const sneaky = await stranger.call('POST', '/api/transactions', input)
    expect(sneaky.status).toBe(400)

    const lists = [
      (await stranger.call('GET', '/api/categories')).body,
      (await stranger.call('GET', `/api/transactions?category=${category.body.id}`)).body.items,
      (await stranger.call('GET', '/api/transactions?q=secret')).body.items,
      await (await stranger.call('GET', '/api/transactions/export?q=secret')).body,
    ]
    for (const list of lists) {
      const ids = list.map((row: { id: string }) => row.id)
      expect(ids).not.toContain(category.body.id)
      expect(ids).not.toContain(transaction.body.id)
    }

    const ownerStill = await owner.call('GET', '/api/transactions?q=secret')
    expect(ownerStill.body.total).toBe(1)
  })

  it('keeps accounts apart', async () => {
    const owner = await asGuest(app)
    await owner.call('POST', '/api/auth/sign-up', {
      email: 'owner@example.com',
      password: 'owner password',
    })
    const ownerCategories = (await owner.call('GET', '/api/categories')).body
    const stranger = await asGuest(app)
    const strangerCategories = (await stranger.call('GET', '/api/categories')).body

    const deletion = await stranger.call('DELETE', '/api/account', { password: 'owner password' })
    const guess = await stranger.call('POST', '/api/auth/sign-in', {
      email: 'owner@example.com',
      password: 'a wrong guess',
    })

    expect(deletion.status).toBe(403)
    expect(guess.status).toBe(401)
    expect((await stranger.call('GET', '/api/categories')).body).toEqual(strangerCategories)
    expect((await owner.call('GET', '/api/categories')).body).toEqual(ownerCategories)
  })
})
