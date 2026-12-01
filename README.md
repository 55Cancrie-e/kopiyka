# Kopiyka

A small personal finance tracker. Log what comes in and what goes out, set monthly limits per
category and see where the money went. Named after the kopiyka, the smallest Ukrainian coin.

**Live demo:** https://55cancrie-e.github.io/kopiyka/ (opens with demo data, everything stays in
your browser)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/dashboard-dark.png" />
  <img src="docs/dashboard-light.png" alt="Dashboard with the monthly balance, spending by category, daily spending, budgets and a six month trend" />
</picture>

## Features

- **Dashboard** for any month: balance, income against expenses, spending by category, spending by
  day, budget progress and a six month trend.
- **Transactions** with search, filters by type, category and date range, sorting and pagination.
  Filters live in the URL, so a filtered view can be bookmarked or shared.
- **Add, edit and delete** transactions in a dialog with validation. Deleting is optimistic: the row
  disappears at once and comes back if the request fails.
- **CSV import and export.** Bad rows are skipped and reported by line number.
- **Budgets:** categories with colours and optional monthly limits.
- **Settings:** UAH, USD or EUR display, light, dark or system theme, reset to demo or empty data.
- Works on phones, keyboard friendly, respects reduced motion.

![Transactions page with filters and a table of transactions](docs/transactions.png)

## Tech stack

| Area         | Choice                                         |
| ------------ | ---------------------------------------------- |
| UI           | React 19, TypeScript (strict), Tailwind CSS 4  |
| Routing      | React Router, lazy-loaded routes               |
| Server state | TanStack Query                                 |
| Client state | Zustand (UI preferences only)                  |
| Forms        | React Hook Form + Zod                          |
| Charts       | Recharts                                       |
| Tests        | Vitest, Testing Library, user-event            |
| Tooling      | Vite, oxlint, Prettier, GitHub Actions, Vercel |

## A few decisions

- **Money is stored as integers in minor units** (kopiyky, cents). `0.1 + 0.2` never shows up in a
  balance, and parsing user input like `1 234,50` happens in one tested function.
- **A fake API instead of state in components.** `src/api` wraps `localStorage` in async functions
  with a small delay. The UI talks to it through TanStack Query exactly as it would to a real
  backend, so loading states, cache invalidation and optimistic updates are real. Swapping in a
  server means rewriting `src/api` only.
- **Server state and UI state are kept apart.** Transactions and categories go through TanStack
  Query; Zustand only holds the theme and currency.
- **The URL is the source of truth for filters**, parsed and validated in `filters.ts`. Garbage in
  the query string falls back to defaults instead of breaking the page.
- **Native `<dialog>`** for modals: focus trapping, Escape and the backdrop come from the browser.
- **CSV is parsed by hand** (about 50 lines, RFC 4180 quoting). Exported cells that start with `=`,
  `+`, `-` or `@` are escaped so a spreadsheet does not run them as formulas.
- **Pure logic is separate from components.** Filtering, CSV, monthly stats and validation are plain
  functions with unit tests; pages are covered by integration tests that click through the UI.

## Project structure

```
src/
  api/            fake backend: storage, demo data, transactions and categories
  app/            router, layout, error pages
  features/
    dashboard/    monthly stats and charts
    transactions/ table, filters, form, CSV
    categories/   budgets page and category form
    settings/     settings page
  shared/
    lib/          money, dates and other helpers
    settings/     persisted UI preferences
    ui/           buttons, form controls, dialog, feedback states
  test/           test setup, fixtures and render helpers
```

## Getting started

Requires Node.js 22 or newer.

```bash
npm ci
npm run dev
```

| Script               | What it does                        |
| -------------------- | ----------------------------------- |
| `npm run dev`        | Start the dev server                |
| `npm test`           | Run unit and integration tests      |
| `npm run test:watch` | Run tests in watch mode             |
| `npm run lint`       | Lint with oxlint                    |
| `npm run typecheck`  | Type-check the project              |
| `npm run format`     | Format with Prettier                |
| `npm run build`      | Type-check and build for production |

## Deployment

GitHub Actions runs lint, formatting, type checks, tests and a production build on every push and
pull request. Vercel builds and deploys `main`. `vercel.json` sends every path to `index.html`, so
client-side routes like `/transactions` also work when opened directly.

## What I would add next

- A real backend (the `src/api` layer is the only part that would change)
- Recurring transactions such as rent and subscriptions
- Ukrainian translation
- Offline support as a PWA

## License

[MIT](LICENSE)
