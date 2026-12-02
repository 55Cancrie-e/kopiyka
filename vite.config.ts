/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@contract': fileURLToPath(new URL('./contract', import.meta.url)),
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    // The API runs next to Vite in development (npm run dev); the browser sees one origin.
    proxy: { '/api': `http://localhost:${process.env.API_PORT ?? 8787}` },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'web',
          environment: 'jsdom',
          include: ['src/**/*.test.{ts,tsx}'],
          setupFiles: ['./src/test/setup.ts'],
          css: false,
        },
      },
      {
        extends: true,
        test: {
          name: 'server',
          environment: 'node',
          include: ['server/**/*.test.ts', 'contract/**/*.test.ts', 'scripts/**/*.test.ts'],
          // Each test file starts its own Postgres (PGlite, WebAssembly); give it room when many
          // start at once.
          testTimeout: 20_000,
          // Server code runs in UTC on Vercel; test it in UTC too, whatever the machine's zone.
          env: { TZ: 'UTC' },
        },
      },
    ],
  },
})
