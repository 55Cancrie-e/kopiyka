import { createBrowserRouter, type RouteObject } from 'react-router'
import { PageSkeleton } from '@/shared/ui/PageSkeleton'
import { NotFoundPage } from '@/pages/not-found'
import { RootLayout } from '../layouts/RootLayout'
import { RouteError } from './RouteError'

export const routes: RouteObject[] = [
  {
    path: '/',
    Component: RootLayout,
    ErrorBoundary: RouteError,
    HydrateFallback: PageSkeleton,
    children: [
      {
        index: true,
        // The dashboard pulls in the charting library, so it gets its own chunk.
        lazy: async () => ({
          Component: (await import('@/pages/dashboard')).DashboardPage,
        }),
      },
      {
        path: 'transactions',
        lazy: async () => ({
          Component: (await import('@/pages/transactions')).TransactionsPage,
        }),
      },
      {
        path: 'budgets',
        lazy: async () => ({
          Component: (await import('@/pages/budgets')).BudgetsPage,
        }),
      },
      {
        path: 'settings',
        lazy: async () => ({
          Component: (await import('@/pages/settings')).SettingsPage,
        }),
      },
      {
        path: 'sign-in',
        lazy: async () => ({
          Component: (await import('@/pages/sign-in')).SignInPage,
        }),
      },
      {
        path: 'sign-up',
        lazy: async () => ({
          Component: (await import('@/pages/sign-up')).SignUpPage,
        }),
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
]

/** Uses Vite's base URL, so the app also works when served from a sub-path. */
export function createRouter() {
  return createBrowserRouter(routes, { basename: import.meta.env.BASE_URL })
}
