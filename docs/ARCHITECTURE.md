# Architecture

Kopiyka follows [Feature-Sliced Design](https://feature-sliced.design) 2.1. The code is split into
layers by how much of the app a piece knows about, and each layer may only use the ones below it.
The rules are checked by [Steiger](https://github.com/feature-sliced/steiger) as part of
`npm run lint`, so they hold without anyone having to remember them.

## Layers

| Layer       | Holds                                                  | In Kopiyka                                                      |
| ----------- | ------------------------------------------------------ | --------------------------------------------------------------- |
| `app/`      | What runs once: router, query client, layout, styles   | `router/`, `query/`, `layouts/`, `styles/`                      |
| `pages/`    | One folder per route                                   | `dashboard`, `transactions`, `budgets`, `settings`, `not-found` |
| `widgets/`  | Large UI blocks used by several pages or by the layout | `app-header`                                                    |
| `features/` | User actions used in more than one place               | `transaction-editor` (dashboard and transactions pages)         |
| `entities/` | Business objects: their types, data hooks, small UI    | `transaction`, `category`                                       |
| `shared/`   | Code that knows nothing about finance                  | `api/`, `ui/`, `lib/`, `preferences/`                           |

Two folders sit outside the layers on purpose:

- `src/server/` is a stand-in for a backend. It keeps data in `localStorage` and answers with a
  small delay, so the UI is written as it would be against a real API.
- `src/test/` holds the test setup, fixtures and a render helper.

## The import rule

1. A module imports only from layers below its own. A page may use widgets, features, entities and
   shared code; an entity may use only shared code.
2. Slices on the same layer do not import each other. The one exception is between entities, through
   an explicit `@x` file: `entities/category/@x/transaction.ts` is everything the transaction entity
   may know about categories (it needs the type for month statistics).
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
component → entity hook (TanStack Query) → apiClient (shared/api) → src/server (localStorage)
```

- `shared/api/types.ts` is the contract between the app and its data source.
- `shared/api/client.ts` is the only part of the app that calls `src/server`. The other one is
  `main.tsx`, which seeds demo data on the first visit. A lint rule (`no-restricted-imports` in
  `.oxlintrc.json`) rejects any other import of `@/server`; tests may use it to seed data.
- Errors the backend raises reach the UI as an `ApiError` with an HTTP-like `status`, a `code` for
  code to branch on and a `message` ready to show.
- Server state lives in TanStack Query. Zustand (`shared/preferences`) only holds the theme and
  currency.

## Where new code goes

| You are adding                       | Put it in                                                                           |
| ------------------------------------ | ----------------------------------------------------------------------------------- |
| A generic control (a toggle, a tab)  | `shared/ui/<Name>/`                                                                 |
| A field on transactions              | `shared/api/types.ts`, `src/server`, then the form in `features/transaction-editor` |
| A new screen                         | `pages/<name>/` and a route in `app/router/routes.tsx`                              |
| A block that a second page now needs | Move it from the page to `widgets/` or `features/`                                  |
| A new business object (an account)   | `entities/<name>/` with `model`, `api` and, if needed, `ui`                         |

## Atomic design, mapped

For readers who think in atomic design:

- Atoms and molecules are `shared/ui`.
- Domain molecules, such as the category dot, are `entities/*/ui`.
- Organisms are `pages/*/ui` while one page uses them, then `widgets` or `features`.
- Templates are `app/layouts`.
- Pages are `pages`.

## Next steps this structure is ready for

**A real API.**

1. Add `shared/api/http.ts`, a `fetch` wrapper that turns error responses into `ApiError`.
2. Switch the inside of `shared/api/client.ts` to HTTP calls.
3. Turn `src/server` into mock request handlers (for example with MSW) for tests and the demo, and
   move the first-visit seeding in `main.tsx` there too.
4. Move filtering and paging of transactions to query parameters, so the server does that work.

Entity hooks and pages keep calling the same methods.

**Authentication.**

1. Add `entities/session` for the current user and token.
2. Add `features/auth` for the sign-in and sign-out actions, and a `pages/sign-in` page.
3. Guard routes in `app/router`.
4. Let the HTTP client attach the token and react to `401` responses in one place.
