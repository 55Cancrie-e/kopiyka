// Applies database migrations to the database in DATABASE_URL (Neon). Runs during the Vercel
// build, so every deploy updates its own database first. Without DATABASE_URL it does nothing:
// local development and tests migrate their PGlite database on start.
import { fileURLToPath } from 'node:url'
import { Pool } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-serverless'
import { migrate } from 'drizzle-orm/neon-serverless/migrator'

const url = process.env.DATABASE_URL
if (!url) {
  console.log('migrate: DATABASE_URL is not set, skipping (the API will answer 503 until it is).')
  process.exit(0)
}

const pool = new Pool({ connectionString: url })
try {
  await migrate(drizzle({ client: pool }), {
    migrationsFolder: fileURLToPath(new URL('../server/db/migrations', import.meta.url)),
  })
  console.log('migrate: database is up to date.')
} finally {
  await pool.end()
}
