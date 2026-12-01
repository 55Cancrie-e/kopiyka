import type { ReactNode } from 'react'

/** A titled list of categories (expenses or income). The heading names the list for screen readers. */
export function CategorySection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`section-${title}`} className="flex flex-col gap-3">
      <h2 id={`section-${title}`} className="text-lg font-semibold">
        {title}
      </h2>
      <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
        {children}
      </ul>
    </section>
  )
}
