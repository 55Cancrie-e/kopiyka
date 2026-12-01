import { describe, expect, it } from 'vitest'
import { createRepository, readCollection, writeCollection } from './storage'

interface Item {
  id: string
  label: string
}

describe('createRepository', () => {
  it('creates, lists, updates and removes items', async () => {
    const repo = createRepository<Item>('items')

    await repo.create({ id: 'a', label: 'First' })
    await repo.createMany([{ id: 'b', label: 'Second' }])
    expect(await repo.list()).toHaveLength(2)

    const updated = await repo.update('a', { label: 'Renamed' })
    expect(updated).toEqual({ id: 'a', label: 'Renamed' })

    await repo.remove('b')
    expect(await repo.list()).toEqual([{ id: 'a', label: 'Renamed' }])
  })

  it('rejects updates and removals of missing items', async () => {
    const repo = createRepository<Item>('items')
    const notFound = { name: 'ApiError', status: 404, code: 'not_found' }
    await expect(repo.update('missing', { label: 'x' })).rejects.toMatchObject(notFound)
    await expect(repo.remove('missing')).rejects.toMatchObject(notFound)
  })

  it('stores collections under the kopiyka:v1: prefix', () => {
    writeCollection('items', [{ id: 'a', label: 'First' }])
    expect(localStorage.getItem('kopiyka:v1:items')).toBe('[{"id":"a","label":"First"}]')
  })

  it('falls back to an empty list when storage is corrupted', () => {
    localStorage.setItem('kopiyka:v1:items', '{not json')
    expect(readCollection('items')).toEqual([])

    localStorage.setItem('kopiyka:v1:items', '{"id":"a"}')
    expect(readCollection('items')).toEqual([])
  })
})
