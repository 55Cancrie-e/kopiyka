// Applies database migrations to the database in DATABASE_URL (Neon). Runs during the Vercel
// build, so every deploy updates its own database first. Without DATABASE_URL it does nothing:
// local development and tests migrate their PGlite database on start.
import { pathToFileURL, fileURLToPath } from 'node:url'
import { Pool } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-serverless'
import { migrate as runMigrations } from 'drizzle-orm/neon-serverless/migrator'

const migrationsFolder = fileURLToPath(new URL('../server/db/migrations', import.meta.url))

/**
 * Migrates the database at `url`. Resolves to 'skipped' without a url, so the caller (the Vercel
 * build) carries on and the deployed API answers 503 until a database is connected.
 * @param {string | undefined} url
 * @returns {Promise<'skipped' | 'migrated'>}
 */
export async function migrate(url) {
  if (!url) {
    console.log('migrate: DATABASE_URL is not set, skipping (the API will answer 503 until it is).')
    return 'skipped'
  }
  const pool = new Pool({ connectionString: url })
  try {
    await runMigrations(drizzle({ client: pool }), { migrationsFolder })
    console.log('migrate: database is up to date.')
    return 'migrated'
  } finally {
    await pool.end()
  }
}

// `node scripts/migrate.mjs` (npm run db:migrate) runs it directly.
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  await migrate(process.env.DATABASE_URL)
}
