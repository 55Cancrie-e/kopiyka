import { createBrowserRouter, type RouteObject } from 'react-router'
import { PageSkeleton } from '@/shared/ui/PageSkeleton'
import { NotFoundPage, RouteError } from './errors'
import { Layout } from './Layout'

export const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    ErrorBoundary: RouteError,
    HydrateFallback: PageSkeleton,
    children: [
      {
        index: true,
        // The dashboard pulls in the charting library, so it gets its own chunk.
        lazy: async () => ({
          Component: (await import('@/features/dashboard/DashboardPage')).DashboardPage,
        }),
      },
      {
        path: 'transactions',
        lazy: async () => ({
          Component: (await import('@/features/transactions/TransactionsPage')).TransactionsPage,
        }),
      },
      {
        path: 'budgets',
        lazy: async () => ({
          Component: (await import('@/features/categories/BudgetsPage')).BudgetsPage,
        }),
      },
      {
        path: 'settings',
        lazy: async () => ({
          Component: (await import('@/features/settings/SettingsPage')).SettingsPage,
        }),
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
]

export function createRouter() {
  return createBrowserRouter(routes, { basename: import.meta.env.BASE_URL })
}
