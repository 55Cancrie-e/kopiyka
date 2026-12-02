import { Outlet, ScrollRestoration } from 'react-router'
import { AppHeader } from '@/widgets/app-header'
import { useApplyTheme } from './useApplyTheme'

/** The frame around every page: header, main content and footer, plus theme and scroll handling. */
export function RootLayout() {
  useApplyTheme()

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <Outlet />
      </main>

      <footer className="mx-auto w-full max-w-6xl px-4 pb-8 text-sm text-muted sm:px-6">
        Demo data on a shared server. It's deleted after 14 days without a visit.
      </footer>
      <ScrollRestoration />
    </div>
  )
}
