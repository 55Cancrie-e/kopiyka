# Architecture

Kopiyka has three parts in one package:

- `src/` is the app. It follows [Feature-Sliced Design](https://feature-sliced.design) 2.1: the code
  is split into layers by how much of the app a piece knows about, and each layer may only use the
  ones below it. [Steiger](https://github.com/feature-sliced/steiger) checks the rules as part of
  `npm run lint`, so they hold without anyone having to remember them.
- `server/` is the API: a [Hono](https://hono.dev) app on Node with Postgres through
  [Drizzle](https://orm.drizzle.team).
- `contract/` is what both sides agree on: Zod schemas, filter parsing, calendar helpers and the
  `ApiError` type.

oxlint keeps the three apart: the app never imports `server/`, the server never imports the app,
and the contract imports neither. Both sides import the contract as `@contract/…`.

## The app's layers

| Layer       | Holds                                                  | In Kopiyka                                                      |
| ----------- | ------------------------------------------------------ | --------------------------------------------------------------- |
| `app/`      | What runs once: router, query client, session, layout  | `router/`, `query/`, `session/`, `layouts/`, `styles/`          |
| `pages/`    | One folder per route                                   | `dashboard`, `transactions`, `budgets`, `settings`, `not-found` |
| `widgets/`  | Large UI blocks used by several pages or by the layout | `app-header`                                                    |
| `features/` | User actions used in more than one place               | `transaction-editor` (dashboard and transactions pages)         |
| `entities/` | Business objects: their types, data hooks, small UI    | `transaction`, `category`                                       |
| `shared/`   | Code that knows nothing about finance                  | `api/`, `ui/`, `lib/`, `preferences/`                           |

`src/test/` sits outside the layers on purpose: test setup, fixtures, a render helper and the API
test stand.

## The import rule

1. A module imports only from layers below its own. A page may use widgets, features, entities and
   shared code; an entity may use only shared code.
2. Slices on the same layer do not import each other. If two entities ever need each other, FSD's
   `@x` notation makes it explicit: `entities/a/@x/b.ts` is everything entity `b` may know about `a`.
3. Other code reaches a slice only through its `index.ts`. Anything not exported there is private
   and can change freely.

## Pages first

Code used by one page lives inside that page, in `pages/<name>/ui`, `model` or `lib`. It moves down
to `widgets/` or `features/` only when a second page needs it. This keeps the lower layers small:
every slice there is used by more than one page, or by the app layer (the header is used only by the
root layout). Steiger flags a slice with a single user anywhere else (`fsd/insignificant-slice`).

When something does move:

- **Feature**: a user action with its own logic, such as adding or editing a transaction.
- **Widget**: a self-contained block of UI that combines entities and features, such as the header.

## Inside a slice

A slice is split into segments by purpose:

- `ui/` for React components, one component per file
- `model/` for state, hooks and validation schemas
- `api/` for data hooks (TanStack Query)
- `lib/` for pure helpers
- `config/` for constants

`index.ts` is the public API. Every export there has a short doc comment: what it is for, and why
when the reason is not obvious.

`shared/ui` has no single `index.ts`. Each component has its own folder and is imported by path
(`@/shared/ui/Button`), so importing one component never pulls in the rest.

## How data flows

```
component → entity hook (TanStack Query) → apiClient → HTTP /api → Hono route → service → Postgres
```

- **Contract.** Request bodies are checked against `contract/` schemas on the server; the app takes
  its types from the same schemas.
- **apiClient** (`shared/api/client.ts`) is the app's only way to the API. `shared/api/http.ts`
  sends JSON, turns error answers into `ApiError` and, when a session has ended (`401 no_session`),
  starts a new one once and repeats a read. A write fails with "Your session ended, so this wasn't
  saved." instead: it was meant for the old user.
- **Errors.** Every non-2xx answer is `{ error: { code, message, details? } }`. Services throw
  `ApiError` with a status and a code; anything unexpected becomes `500 internal_error` and is only
  logged on the server.
- **Server state** lives in TanStack Query. Lists keep the previous page on screen while the next
  loads, and a delete disappears from every cached list at once and comes back if it fails.
  Zustand (`shared/preferences`) only holds the theme, the currency and whether a member was
  signed in in this browser.

## Guests and sessions

Every visitor starts with a guest workspace, and can turn it into an account (next section):

1. Before rendering any page, the app's `SessionGate` calls `POST /api/session` once.
2. Without a valid cookie the server creates a guest user, seeds the demo data (dated by the
   visitor's own calendar when it is within a day of the server's), and sets the
   `kopiyka_session` cookie: random, `HttpOnly`, `SameSite=Lax`, `Path=/api`, 30 days, `Secure` in
   production. Only its SHA-256 is stored.
3. Every other route needs the session and only touches rows with that user's id. Postgres backs
   this up: a transaction can only point at a category of the same user.
4. Sessions renew when under 15 days are left. Guests not seen for 14 days are deleted with their
   data, a batch at a time, whenever a new guest arrives. Members are never deleted this way.
5. Other websites cannot act with the cookie: the API refuses requests the browser marks
   `Sec-Fetch-Site: cross-site` and accepts writes only as `application/json`, which a page on
   another site cannot send without a preflight the API never allows.
6. If a session ends while a tab is open, the first requests to notice share one renewal and the
   app drops everything it had loaded (`replaceSession` resets every query but the session),
   because the data belongs to the old user.

## Accounts

`users.email` (trimmed and lowercased, unique) and `users.password_hash` are empty for a guest and
set for a member; a check constraint keeps it that way. The routes, all under `/api`:

| Route                   | Body                  | Does                                                                                                                                                               |
| ----------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `POST /auth/sign-up`    | `{ email, password }` | The session's guest becomes a member; its data stays. `409 email_taken`, `409 already_member`                                                                      |
| `POST /auth/sign-in`    | `{ email, password }` | Opens the account. A guest this browser held is deleted with its data; another member's session here only ends. `401 invalid_credentials`, `429 too_many_attempts` |
| `POST /auth/sign-out`   | `{}`                  | Ends the session and clears the cookie (`204`). The app then calls `POST /session` for a fresh guest                                                               |
| `PUT /account/password` | `{ current, next }`   | New password; the account's other sessions end, this one stays (`204`)                                                                                             |
| `DELETE /account`       | `{ password }`        | Deletes the user, its data and sessions, and clears the cookie (`204`)                                                                                             |

Sign-up and sign-in answer `{ user }` like `POST /session` and replace the cookie with a new token.
The account routes answer `403 not_member` to a guest.

- **Passwords** are 8 to 128 characters, never trimmed, NFKC-normalised, and hashed with Node's
  `crypto.scrypt` (N = 2^15, r = 8, p = 1, 16-byte salt, 64-byte key). The hash is stored as
  `scrypt$N$r$p$salt$hash`, so the cost can rise later without breaking old hashes
  (`server/lib/passwords.ts`).
- **Same answer for unknown and wrong.** Sign-in says "Email or password is incorrect." either way,
  and an unknown email is still checked against a dummy hash so it takes as long.
- **Attempt limit.** Every failed password check writes a row to `sign_in_attempts`. With five rows
  for an email in the last 15 minutes, checks for that email answer `429` until the window passes;
  a success deletes the email's rows. The limit covers sign-in, Change password and Delete account
  (`server/services/accounts.ts`).
- **On the app side** `entities/session` owns the session query and `replaceSession`, which every
  switch of user goes through. `features/auth` has the sign-up and sign-in form, Sign out and the
  "You've been signed out" notice; `pages/sign-in` and `pages/sign-up` send members to the
  dashboard; Settings has the Account section.
- **Signed-out notice.** The preferences store remembers that a member was signed in here. If the
  session then turns out to be a guest (it expired, or the account was deleted elsewhere), the app
  says so until the notice is closed. Signing out and deleting the account clear the flag in the same step as the switch to the new
  guest, so they show nothing.

## The server

```
server/
  app.ts          createApp(getDatabase): middleware, routes, error handling
  routes/         one file per resource: session, auth, account, categories, transactions, stats, data
  services/       business rules, all scoped by user id, no HTTP
  http/           session cookie, request validation, error answers
  db/             Drizzle schema, migrations, clients (Neon or PGlite), demo seed
  lib/            pure helpers such as month statistics and password hashing
  dev.ts          local server for npm run dev
  vercel.ts       the Vercel Function entry
```

- **Database.** With `DATABASE_URL` the server talks to Neon. Without it, outside production, it uses
  PGlite (Postgres compiled to WebAssembly) stored in `.data/`, and tests use PGlite in memory. Names
  and notes keep a lowercased copy so case-insensitive search and unique names work for Cyrillic
  whatever the database's locale.
- **Migrations.** Change `server/db/schema.ts`, run `npm run db:generate`, commit the new file in
  `server/db/migrations`. Deploys apply it (`scripts/migrate.mjs`); PGlite applies it on start.
- **Deploy.** `scripts/build-vercel.mjs` writes Vercel's Build Output API: the site, the API bundled by
  esbuild into one function, and the routes (`/api/*` to the function, everything else to
  `index.html`). `vercel.json` must not have rewrites of its own.

## Tests

- `server/**` and `contract/**` run in Node (Vitest project `server`): services and routes against a
  fresh PGlite database per file.
- `src/**` runs in jsdom (project `web`). MSW sends every `/api/*` request to the real Hono app in
  the same process, on an in-memory database, with a cookie jar like a browser's. Each test starts
  as an empty guest; `seedForTest` fills in fixtures, `startMember` signs the browser in to an
  account and `createAccount` makes one without touching the browser.

## Where new code goes

| You are adding                       | Put it in                                                                                                      |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| A generic control (a toggle, a tab)  | `shared/ui/<Name>/`                                                                                            |
| A field on transactions              | `contract/domain.ts`, the schema and a migration, the service, then the form in `features/transaction-editor`  |
| A new screen                         | `pages/<name>/` and a route in `app/router/routes.tsx`                                                         |
| A new API endpoint                   | a schema in `contract/`, a service in `server/services/`, a route in `server/routes/`, a method on `apiClient` |
| A block that a second page now needs | Move it from the page to `widgets/` or `features/`                                                             |
| A new business object (an account)   | `entities/<name>/` with `model`, `api` and, if needed, `ui`                                                    |

## Atomic design, mapped

For readers who think in atomic design:

- Atoms and molecules are `shared/ui`.
- Domain molecules, such as the category dot, are `entities/*/ui`.
- Organisms are `pages/*/ui` while one page uses them, then `widgets` or `features`.
- Templates are `app/layouts`.
- Pages are `pages`.

## Next step: password reset

Nothing sends email yet. With an email provider, reset needs a `password_resets` table (a hashed
token and an expiry) and two routes: one that emails a link, one that sets the new password and
ends the account's sessions. Email confirmation would add `users.email_verified_at`.
