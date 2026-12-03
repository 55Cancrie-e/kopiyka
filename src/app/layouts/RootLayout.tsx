import { Link, Outlet, ScrollRestoration } from 'react-router'
import { useSessionUser } from '@/entities/session'
import { SignedOutNotice } from '@/features/auth'
import { AppHeader } from '@/widgets/app-header'
import { useApplyTheme } from './useApplyTheme'

/** The frame around every page: header, main content and footer, plus theme and scroll handling. */
export function RootLayout() {
  useApplyTheme()
  const user = useSessionUser()

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <Outlet />
      </main>

      {/* pb-24 keeps the pinned "Add transaction" button off the footer text. */}
      <footer className="mx-auto w-full max-w-6xl px-4 pb-24 text-sm text-muted sm:px-6">
        {user?.kind === 'member' ? (
          'Your data is private to your account.'
        ) : (
          <>
            Demo data on a shared server. It's deleted after 14 days without a visit.{' '}
            <Link to="/sign-up" className="font-medium text-brass underline underline-offset-4">
              Create an account
            </Link>{' '}
            to keep it.
          </>
        )}
      </footer>
      <SignedOutNotice />
      <ScrollRestoration />
    </div>
  )
}
