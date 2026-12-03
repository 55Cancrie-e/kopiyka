# Kopiyka

A small personal finance tracker. Log what comes in and what goes out, set monthly limits per
category and see where the money went. Named after the kopiyka, the smallest Ukrainian coin.

**Live demo:** https://kopiyka-phi.vercel.app (every visitor gets their own workspace with demo
data. Create an account to keep it; a guest workspace is deleted after 14 days without a visit)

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
- **Accounts.** Sign up with an email and a password to keep the workspace, sign in from any
  browser, change the password or delete the account. Without an account everything still works,
  as a guest.
- **Settings:** UAH, USD or EUR display, light, dark or system theme, reset to demo or empty data.
- **English and Ukrainian**, picked from the browser and switchable in Settings: Ukrainian text,
  number and date formats, and demo data. CSV stays the same in both.
- Works on phones, keyboard friendly, respects reduced motion.

![Transactions page with filters and a table of transactions](docs/transactions.png)

## Tech stack

| Area         | Choice                                                  |
| ------------ | ------------------------------------------------------- |
| UI           | React 19, TypeScript (strict), Tailwind CSS 4           |
| Routing      | React Router, lazy-loaded routes                        |
| Server state | TanStack Query                                          |
| Client state | Zustand (UI preferences only)                           |
| Forms        | React Hook Form + Zod                                   |
| Charts       | Recharts                                                |
| Tests        | Vitest, Testing Library, user-event                     |
| API          | Hono on Node, Zod contract shared with the app          |
| Database     | Postgres (Neon) via Drizzle ORM; PGlite locally         |
| Tooling      | Vite, oxlint, Steiger, Prettier, GitHub Actions, Vercel |

## A few decisions

- **Money is stored as integers in minor units** (kopiyky, cents). `0.1 + 0.2` never shows up in a
  balance, and parsing user input like `1 234,50` happens in one tested function.
- **One contract for both sides.** `contract/` holds the Zod schemas, filter parsing and the
  `ApiError` type. The API validates requests with them and the app takes its types from them, so
  the two cannot drift apart.
- **Guest workspaces instead of a shared demo.** The first request creates a guest user, seeds the
  demo data and sets an httpOnly session cookie (only its hash is stored). Nobody can see or change
  anyone else's data, and inactive guests are cleaned up after 14 days. Signing up turns the guest
  into an account in place, so nothing is copied.
- **Accounts on the same sessions, without an auth library.** Passwords are hashed with Node's
  built-in scrypt. Sign-in answers the same for an unknown email and a wrong password, five wrong
  passwords for one email lock it for 15 minutes, and the session token is replaced on sign-up and
  sign-in. Nothing sends email yet, so a forgotten password cannot be reset.
- **The server does the filtering.** Search, filters, sorting, paging and totals are SQL; the page
  sends its URL filters as query parameters. Month statistics come from the API too.
- **The app reaches the API only through `apiClient`** in `shared/api`, via TanStack Query.
  Error answers become one `ApiError`; an ended session is renewed once and a read is retried. A write is not, so it never lands in a
  different workspace.
- **Server state and UI state are kept apart.** Transactions and categories go through TanStack
  Query; Zustand only holds the theme, the currency and whether a member was signed in here.
- **Feature-Sliced Design, pages first.** Layers with a one-way import rule and a public API per
  slice, enforced by a linter. Code moves out of a page only when a second page needs it, so
  shared layers stay small. One component per file.
- **The URL is the source of truth for filters**, parsed and validated in `filters.ts`. Garbage in
  the query string falls back to defaults instead of breaking the page.
- **Native `<dialog>`** for modals: focus trapping, Escape and the backdrop come from the browser.
- **CSV is parsed by hand** (about 50 lines, RFC 4180 quoting). Exported cells that start with `=`,
  `+`, `-` or `@` are escaped so a spreadsheet does not run them as formulas.
- **Logic is kept out of components.** CSV parsing, validation and month statistics are plain
  functions with unit tests, and filtering is SQL behind the API. API services and routes are
  tested against a real (in-memory) Postgres; pages are covered by integration tests that click
  through the UI against the real API.

## Project structure

The code follows [Feature-Sliced Design](https://feature-sliced.design): layers that may only import
from the layers below them, checked by Steiger in `npm run lint`. Code used by one page stays in
that page until a second one needs it. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains the
rules and where new code goes.

```
src/            the app (Feature-Sliced Design)
  app/          router, query client, session gate, root layout, global styles
  pages/
    dashboard/    month overview, charts, budgets summary
    transactions/ table, filters in the URL, CSV import and export
    budgets/      category list with limits, category form
    settings/     currency, theme, demo data and reset
    not-found/
  widgets/
    app-header/   logo and navigation
  features/
    transaction-editor/ add / edit transaction dialog (dashboard and transactions)
  entities/
    transaction/  types, data hooks for lists and month statistics
    category/     types, data hooks, colour palette, category dot
  shared/
    api/          apiClient and the HTTP client
    ui/           one folder per component: Button, Dialog, Field, Money…
    lib/          money, dates, accessibility helpers
    preferences/  persisted theme and currency
  test/         test setup, fixtures, the API test stand (MSW)
contract/       Zod schemas, filters, dates and ApiError shared by app and API
server/         the API (Hono): routes, services, Drizzle schema and migrations
scripts/        Vercel build output and database migrations
```

## Getting started

Requires Node.js 22 or newer. No database or account is needed locally: the API keeps its data in
PGlite (Postgres in WebAssembly) under `.data/`.

```bash
npm ci
npm run dev
```

`npm run dev` starts the site on http://localhost:5173 and the API next to it; Vite forwards
`/api` to the API.

| Script                 | What it does                                 |
| ---------------------- | -------------------------------------------- |
| `npm run dev`          | Start the site and the API                   |
| `npm test`             | Run unit and integration tests               |
| `npm run test:watch`   | Run tests in watch mode                      |
| `npm run lint`         | Lint with oxlint                             |
| `npm run typecheck`    | Type-check the project                       |
| `npm run format`       | Format with Prettier                         |
| `npm run build`        | Type-check and build for production          |
| `npm run db:generate`  | Create a migration after changing the schema |
| `npm run db:migrate`   | Apply migrations to `DATABASE_URL`           |
| `npm run build:vercel` | Build the site and the API for Vercel        |

## Deployment

GitHub Actions runs lint, formatting, type checks, tests and a production build on every push and
pull request. Vercel builds every branch and deploys `main`: `npm run build:vercel` applies database
migrations, builds the site and bundles the API into one function using Vercel's Build Output API.
Routing comes from that output: `/api/*` goes to the function, every other path to `index.html`,
so client-side routes like `/transactions` also work when opened directly.

The database is Postgres on Neon. Its Vercel integration provides `DATABASE_URL` and gives every
preview deployment its own database branch. Without `DATABASE_URL` the deployed API answers
`503 database_not_configured`.

## What I would add next

- Password reset and email confirmation, once there is an email provider
- Rate limiting for creating guest workspaces
- Recurring transactions such as rent and subscriptions
- Offline support as a PWA

## License

[MIT](LICENSE)
