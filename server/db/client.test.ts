import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { openPglite } from './client'

const root = mkdtempSync(join(tmpdir(), 'kopiyka-db-'))

afterAll(() => rmSync(root, { recursive: true, force: true }))

describe('openPglite', () => {
  it('creates the folders for a new local database', async () => {
    const dataDir = join(root, 'nested', 'pglite')

    await openPglite(dataDir)

    expect(existsSync(dataDir)).toBe(true)
  })
})
