// Turns the Vite build and the API into Vercel's Build Output API layout (.vercel/output),
// so Vercel deploys exactly what we built: no TypeScript compile or alias resolution on its side.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { migrate } from './migrate.mjs'

// Migrate first: a deploy whose database cannot be migrated should not go live.
await migrate(process.env.DATABASE_URL)

const root = fileURLToPath(new URL('..', import.meta.url))
const out = `${root}.vercel/output`
const fn = `${out}/functions/api.func`

await rm(out, { recursive: true, force: true })
await mkdir(fn, { recursive: true })
await cp(`${root}dist`, `${out}/static`, { recursive: true })

await build({
  entryPoints: [`${root}server/vercel.ts`],
  outfile: `${fn}/index.mjs`,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  alias: { '@contract': `${root}contract` },
  // PGlite is the local and test database; production always uses Neon, so keep it out.
  external: ['@electric-sql/pglite', 'drizzle-orm/pglite', 'drizzle-orm/pglite/migrator'],
  // The deployed function is always production: Secure cookies, and no local database fallback.
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'info',
})

await writeFile(
  `${fn}/.vc-config.json`,
  JSON.stringify({ runtime: 'nodejs22.x', handler: 'index.mjs', launcherType: 'Nodejs' }, null, 2),
)

await writeFile(
  `${out}/config.json`,
  JSON.stringify(
    {
      version: 3,
      routes: [
        { handle: 'filesystem' },
        { src: '^/api(?:/.*)?$', dest: '/api' },
        { src: '/(.*)', dest: '/index.html' },
      ],
    },
    null,
    2,
  ),
)
