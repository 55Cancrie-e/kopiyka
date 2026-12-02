import { describe, expect, it } from 'vitest'
import { migrate } from './migrate.mjs'

describe('migrate', () => {
  it('skips without a database and lets the build carry on', async () => {
    expect(await migrate(undefined)).toBe('skipped')
  })
})
