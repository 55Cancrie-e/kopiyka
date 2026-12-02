import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import { ApiError } from '@contract/errors'
import { Pool } from '@neondatabase/serverless'
import * as schema from './schema'

/** A Drizzle database over either driver: Neon in production, PGlite locally and in tests. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>

// A plain path string, not \`new URL(...)\`: the browser-like test environment replaces the
// global URL class, which Node's fileURLToPath then rejects.
const migrationsFolder = join(dirname(fileURLToPath(import.meta.url)), 'migrations')

let opened: Promise<Db> | undefined

/**
 * The app's database, opened once per process. With `DATABASE_URL` it connects to Neon (a pool
 * over WebSockets, so transactions work). Without it, outside production, it uses PGlite stored
 * in `.data/pglite` and applies migrations on start, so local development needs no account.
 */
export function getDb(): Promise<Db> {
  // A failed attempt is forgotten, so the next request tries again instead of failing forever.
  opened ??= openDb().catch((error: unknown) => {
    opened = undefined
    throw error
  })
  return opened
}

async function openDb(): Promise<Db> {
  const url = process.env.DATABASE_URL
  if (url) {
    const { drizzle } = await import('drizzle-orm/neon-serverless')
    return drizzle({ client: createNeonPool(url), schema }) as unknown as Db
  }
  if (process.env.NODE_ENV === 'production') {
    throw new ApiError(503, 'database_not_configured', 'The database is not set up yet.')
  }
  return openPglite(process.env.PGLITE_DIR ?? '.data/pglite')
}

/**
 * A Neon connection pool that survives a dropped idle connection. Neon suspends an idle database
 * and Vercel freezes idle functions; without an 'error' listener the pool would throw from the
 * dropped connection and take the whole function down. Idle connections are also closed quickly.
 */
export function createNeonPool(url: string): Pool {
  const pool = new Pool({ connectionString: url, idleTimeoutMillis: 10_000 })
  pool.on('error', (error: Error) => console.error('database pool:', error.message))
  return pool
}

/** PGlite with migrations applied. Without `dataDir` the database lives in memory (tests). */
export async function openPglite(dataDir?: string): Promise<Db> {
  // PGlite creates only the last folder of the path itself.
  if (dataDir) mkdirSync(dataDir, { recursive: true })
  const { PGlite } = await import('@electric-sql/pglite')
  const { drizzle } = await import('drizzle-orm/pglite')
  const { migrate } = await import('drizzle-orm/pglite/migrator')
  const db = drizzle({ client: new PGlite(dataDir), schema })
  await migrate(db, { migrationsFolder })
  return db as unknown as Db
}
