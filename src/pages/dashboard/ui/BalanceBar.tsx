import { cn } from '@/shared/lib/cn'
import { Money } from '@/shared/ui/Money'

interface BalanceBarProps {
  label: string
  /** Minor units. */
  value: number
  /** Bar length relative to the larger of income and expenses, 0..1. */
  ratio: number
  type: 'income' | 'expense'
}

/**
 * One row of the income / expenses comparison: a term, a bar and the amount. The bar is
 * decorative; the amount carries the number for screen readers.
 */
export function BalanceBar({ label, value, ratio, type }: BalanceBarProps) {
  return (
    <div className="grid grid-cols-[5.5rem_1fr] items-center gap-3 sm:grid-cols-[6rem_1fr_9rem]">
      <dt className="text-sm text-muted">{label}</dt>
      <dd aria-hidden className="h-3 rounded-full bg-sunken">
        <div
          className={cn('h-full rounded-full', type === 'income' ? 'bg-income' : 'bg-expense')}
          style={{ width: `${Math.max(ratio * 100, value > 0 ? 1 : 0)}%` }}
        />
      </dd>
      <dd className="col-start-2 text-sm font-medium sm:col-start-auto sm:text-right">
        <Money value={value} />
      </dd>
    </div>
  )
}
