import { Link } from 'react-router'
import type { MonthSummary } from '@/entities/transaction'
import { Money } from '@/shared/ui/Money'
import { ProgressBar } from '@/shared/ui/ProgressBar'

/** This month's spending against each category limit, or a nudge to set one. */
export function BudgetList({ budgets }: { budgets: MonthSummary['budgets'] }) {
  if (budgets.length === 0) {
    return (
      <p className="text-sm text-muted">
        No limits set.{' '}
        <Link to="/budgets" className="font-medium text-ink underline underline-offset-4">
          Add a monthly limit
        </Link>{' '}
        to a category to track it here.
      </p>
    )
  }

  return (
    <ul className="flex flex-col gap-4">
      {budgets.map((budget) => (
        <li key={budget.categoryId} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="font-medium">{budget.name}</span>
            <span className={budget.ratio > 1 ? 'text-expense' : 'text-muted'}>
              <Money value={budget.spent} /> of <Money value={budget.limit} />
            </span>
          </div>
          <ProgressBar
            value={budget.ratio}
            color={budget.color}
            label={`${budget.name}: ${Math.round(budget.ratio * 100)}% of the limit used`}
          />
        </li>
      ))}
    </ul>
  )
}
