import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { createNeonPool, openPglite } from './client'

const root = mkdtempSync(join(tmpdir(), 'kopiyka-db-'))

afterAll(() => rmSync(root, { recursive: true, force: true }))

describe('openPglite', () => {
  it('creates the folders for a new local database', async () => {
    const dataDir = join(root, 'nested', 'pglite')

    await openPglite(dataDir)

    expect(existsSync(dataDir)).toBe(true)
  })
})

describe('createNeonPool', () => {
  it('handles dropped idle connections instead of crashing the process', () => {
    const pool = createNeonPool('postgres://user:secret@example.invalid/db')

    expect(pool.listenerCount('error')).toBeGreaterThan(0)
    expect(() => pool.emit('error', new Error('connection terminated'))).not.toThrow()
  })
})
