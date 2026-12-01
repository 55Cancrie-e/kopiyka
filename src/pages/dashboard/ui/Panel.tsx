import type { ReactNode } from 'react'

interface PanelProps {
  title: string
  /** A small link or button on the right of the title. */
  action?: ReactNode
  children: ReactNode
}

/** A card on the dashboard grid with a title row. */
export function Panel({ title, action, children }: PanelProps) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}
