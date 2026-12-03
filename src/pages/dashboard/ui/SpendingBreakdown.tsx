import { CategoryDot } from '@/entities/category'
import type { MonthSummary } from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { Money } from '@/shared/ui/Money'
import { CategoryDonut } from './CategoryDonut'
import { messages } from './messages'

/** How many categories get their own row; the rest are summed into one. */
const TOP_CATEGORIES = 6

/** The donut of the month's expenses with the biggest categories listed next to it. */
export function SpendingBreakdown({ summary }: { summary: MonthSummary }) {
  const t = useT(messages)
  const top = summary.byCategory.slice(0, TOP_CATEGORIES)
  const rest = summary.byCategory.slice(TOP_CATEGORIES)
  const restAmount = rest.reduce((sum, entry) => sum + entry.amount, 0)

  if (summary.byCategory.length === 0) {
    return <p className="text-sm text-muted">{t.noExpenses}</p>
  }

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
      <figure aria-label={t.byCategory} className="w-full max-w-[220px] shrink-0">
        <CategoryDonut data={summary.byCategory} />
      </figure>
      <ul className="flex w-full flex-col gap-2 text-sm">
        {top.map((entry) => (
          <li key={entry.categoryId} className="flex items-center gap-2.5">
            <CategoryDot color={entry.color} />
            <span className="min-w-0 flex-1 truncate">{entry.name}</span>
            <span className="w-10 text-right text-muted">{Math.round(entry.share * 100)}%</span>
            <Money value={entry.amount} className="shrink-0 text-right font-medium" />
          </li>
        ))}
        {restAmount > 0 && (
          <li className="flex items-center gap-2.5 text-muted">
            <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-line" />
            <span className="flex-1">{t.moreCategories(rest.length)}</span>
            <Money value={restAmount} className="shrink-0 text-right" />
          </li>
        )}
      </ul>
    </div>
  )
}
