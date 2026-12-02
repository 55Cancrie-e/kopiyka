import { openPglite, type Db } from '../db/client'

/** A fresh in-memory Postgres with the app's migrations applied. One per test file is enough. */
export function createTestDb(): Promise<Db> {
  return openPglite()
}
