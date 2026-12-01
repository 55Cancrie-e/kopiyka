import { NavLink, Outlet, ScrollRestoration } from 'react-router'
import { cn } from '@/shared/lib/cn'
import { useApplyTheme } from '@/shared/settings/useApplyTheme'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/transactions', label: 'Transactions' },
  { to: '/budgets', label: 'Budgets' },
  { to: '/settings', label: 'Settings' },
]

export function Layout() {
  useApplyTheme()

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line bg-surface/80 backdrop-blur supports-backdrop-filter:sticky supports-backdrop-filter:top-0 supports-backdrop-filter:z-10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3 sm:px-6">
          <NavLink to="/" className="flex items-center gap-2.5 rounded-full">
            <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="size-7" />
            <span className="text-lg font-semibold tracking-tight">Kopiyka</span>
          </NavLink>
          <nav aria-label="Main" className="-mx-1 flex overflow-x-auto">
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
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <Outlet />
      </main>

      <footer className="mx-auto w-full max-w-6xl px-4 pb-8 text-sm text-muted sm:px-6">
        Your data never leaves this browser.
      </footer>
      <ScrollRestoration />
    </div>
  )
}
