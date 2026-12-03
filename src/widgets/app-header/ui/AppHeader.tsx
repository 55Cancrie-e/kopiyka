import { Link, NavLink } from 'react-router'
import { useSessionUser } from '@/entities/session'
import { SignOutButton } from '@/features/auth'
import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/cn'
import { buttonClass } from '@/shared/ui/Button'
import { messages } from './messages'

const NAV_ITEMS: {
  to: string
  label: 'dashboard' | 'transactions' | 'budgets' | 'settings'
  end?: boolean
}[] = [
  { to: '/', label: 'dashboard', end: true },
  { to: '/transactions', label: 'transactions' },
  { to: '/budgets', label: 'budgets' },
  { to: '/settings', label: 'settings' },
]

/**
 * Logo, main navigation and the account: sign-in links for a guest, the email and Sign out for a
 * member. Sticks to the top where the browser can blur what scrolls under it.
 */
export function AppHeader() {
  const user = useSessionUser()
  const t = useT(messages)

  return (
    <header className="border-b border-line bg-surface/80 backdrop-blur supports-backdrop-filter:sticky supports-backdrop-filter:top-0 supports-backdrop-filter:z-10">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3 sm:px-6">
        <NavLink to="/" className="flex items-center gap-2.5 rounded-full">
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="size-7" />
          <span className="text-lg font-semibold tracking-tight">{t.brand}</span>
        </NavLink>
        {/* On phones the account sits next to the logo and the navigation wraps below. */}
        <div className="ml-auto flex items-center gap-2 sm:order-last">
          {user?.kind === 'member' ? (
            <>
              <span
                className="hidden max-w-56 truncate text-sm text-muted sm:block"
                title={user.email ?? undefined}
              >
                {user.email}
              </span>
              <SignOutButton size="sm" />
            </>
          ) : user ? (
            <>
              <Link to="/sign-in" className={buttonClass({ variant: 'ghost', size: 'sm' })}>
                {t.signIn}
              </Link>
              <Link to="/sign-up" className={buttonClass({ variant: 'primary', size: 'sm' })}>
                {t.createAccount}
              </Link>
            </>
          ) : null}
        </div>
        <nav aria-label={t.nav} className="-mx-1 flex w-full overflow-x-auto sm:w-auto">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'relative rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
                  isActive ? 'bg-sunken text-ink' : 'text-muted hover:text-ink',
                )
              }
            >
              {t[item.label]}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  )
}
