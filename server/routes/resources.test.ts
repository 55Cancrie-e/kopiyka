import { beforeAll, describe, expect, it } from 'vitest'
import { createApp } from '../app'
import { asGuest } from '../test/client'
import { createTestDb } from '../test/db'

let app: ReturnType<typeof createApp>

beforeAll(async () => {
  const db = await createTestDb()
  app = createApp(async () => db)
})

const category = { name: 'Books', type: 'expense', color: '#2f7d5b', budget: 50_000 }

async function guestWithBooks() {
  const guest = await asGuest(app)
  const created = await guest.call('POST', '/api/categories', category)
  const input = {
    type: 'expense',
    amount: 12_345,
    categoryId: created.body.id,
    date: '2026-11-15',
    note: 'Kobzar',
  }
  return { ...guest, books: created.body, input }
}

describe('categories routes', () => {
  it('lists, creates, updates and deletes categories', async () => {
    const { call, books } = await guestWithBooks()
    expect(books).toMatchObject({ name: 'Books', budget: 50_000 })

    const list = await call('GET', '/api/categories')
    expect(list.body.find((c: { id: string }) => c.id === books.id)).toMatchObject({
      transactionCount: 0,
    })

    const updated = await call('PUT', `/api/categories/${books.id}`, {
      ...category,
      name: 'Novels',
    })
    expect(updated.body.name).toBe('Novels')

    expect((await call('DELETE', `/api/categories/${books.id}`)).status).toBe(204)
  })

  it('explains why a category in use cannot be deleted', async () => {
    const { call, books, input } = await guestWithBooks()
    await call('POST', '/api/transactions', input)

    const response = await call('DELETE', `/api/categories/${books.id}`)

    expect(response.status).toBe(409)
    expect(response.body.error).toMatchObject({ code: 'category_in_use', details: { count: 1 } })
  })
})

describe('transactions routes', () => {
  it('creates, lists, updates, exports and deletes transactions', async () => {
    const { call, input } = await guestWithBooks()
    const created = await call('POST', '/api/transactions', input)
    expect(created.status).toBe(201)

    const page = await call('GET', '/api/transactions?q=kobzar')
    expect(page.body).toMatchObject({ total: 1, page: 1, pageCount: 1 })
    expect(page.body.items[0].id).toBe(created.body.id)

    const updated = await call('PUT', `/api/transactions/${created.body.id}`, {
      ...input,
      note: 'Zapovit',
    })
    expect(updated.body.note).toBe('Zapovit')

    const exported = await call('GET', '/api/transactions/export?type=expense')
    expect(exported.body.length).toBeGreaterThan(1)

    expect((await call('DELETE', `/api/transactions/${created.body.id}`)).status).toBe(204)
  })

  it('imports rows', async () => {
    const { call, input } = await guestWithBooks()
    const response = await call('POST', '/api/transactions/import', [input, input])
    expect(response.body).toEqual({ imported: 2 })
  })

  it('reports bad input as validation_error', async () => {
    const { call, input } = await guestWithBooks()
    const response = await call('POST', '/api/transactions', { ...input, amount: -5 })

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('validation_error')
    expect(response.body.error.details.issues[0].path).toEqual(['amount'])
  })

  it('reports a body that is not JSON as validation_error', async () => {
    const { cookie } = await guestWithBooks()
    const response = await app.request('/api/transactions', {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/json' },
      body: '{not json',
    })
    expect(response.status).toBe(400)
  })
})

describe('stats and data routes', () => {
  it('answers the month summary and trend', async () => {
    const { call } = await guestWithBooks()
    const month = await call('GET', '/api/stats/month?month=2026-11')
    const trend = await call('GET', '/api/stats/trend?end=2026-11&count=6')

    expect(month.body).toHaveProperty('balance')
    expect(trend.body).toHaveLength(6)
    expect((await call('GET', '/api/stats/month?month=nope')).status).toBe(400)
    expect((await call('GET', '/api/stats/month?month=0000-01')).status).toBe(400)
    expect((await call('GET', '/api/stats/trend?end=0000-01')).status).toBe(400)
  })

  it('resets the data', async () => {
    const { call } = await guestWithBooks()
    expect((await call('POST', '/api/data/reset', { withDemo: false })).status).toBe(204)
    expect((await call('GET', '/api/transactions')).body.total).toBe(0)
  })
})
