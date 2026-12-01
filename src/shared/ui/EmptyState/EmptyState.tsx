import type { ReactNode } from 'react'

interface EmptyStateProps {
  title: string
  /** One or two sentences on what to do next. */
  children?: ReactNode
  /** Usually a button that fixes the emptiness, e.g. "Add transaction". */
  action?: ReactNode
}

/** What a list shows when there is nothing in it yet, or nothing matches the filters. */
export function EmptyState({ title, children, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-line px-6 py-12 text-center">
      <p className="font-semibold">{title}</p>
      {children && <p className="max-w-sm text-sm text-muted">{children}</p>}
      {action}
    </div>
  )
}
