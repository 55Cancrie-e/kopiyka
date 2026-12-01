import type { MonthSummary } from '@/entities/transaction'
import { cn } from '@/shared/lib/cn'
import { formatMoney } from '@/shared/lib/money'
import { useCurrency } from '@/shared/preferences'
import { describeBalance } from '../lib/describeBalance'
import { BalanceBar } from './BalanceBar'

/** The month's balance, set large, with kopiyky as a quieter suffix. */
export function BalanceOverview({ summary }: { summary: MonthSummary }) {
  const currency = useCurrency()
  const { income, expense, balance } = summary
  const formatted = formatMoney(balance, currency)
  const [, whole = formatted, fraction = ''] = /^(.*?)(\.\d+)?$/.exec(formatted) ?? []
  const widest = Math.max(income, expense, 1)

  return (
    <section aria-label="Balance" className="flex flex-col gap-6">
      <div>
        <p className="text-muted">
          {balance < 0 ? 'Overspent this month' : 'Left over this month'}
        </p>
        <p
          className={cn(
            'mt-1 text-6xl leading-none font-semibold tracking-tighter tabular-nums sm:text-7xl',
            balance < 0 && 'text-expense',
          )}
        >
          {whole}
          <span className="text-3xl tracking-tight text-muted sm:text-4xl">{fraction}</span>
        </p>
        <p className="mt-3 text-muted">{describeBalance(income, expense)}</p>
      </div>

      <dl className="grid max-w-xl gap-2.5">
        <BalanceBar label="Came in" value={income} ratio={income / widest} type="income" />
        <BalanceBar label="Went out" value={expense} ratio={expense / widest} type="expense" />
      </dl>
    </section>
  )
}
