import { useCurrency } from '@/shared/preferences'
import { cn } from '@/shared/lib/cn'
import { formatMoney } from '@/shared/lib/money'
import { Money } from '@/shared/ui/Money'
import type { MonthSummary } from '@/entities/transaction'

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
        <p className="mt-3 text-muted">{describe(income, expense)}</p>
      </div>

      <dl className="grid max-w-xl gap-2.5">
        <Bar label="Came in" value={income} ratio={income / widest} type="income" />
        <Bar label="Went out" value={expense} ratio={expense / widest} type="expense" />
      </dl>
    </section>
  )
}

function Bar({
  label,
  value,
  ratio,
  type,
}: {
  label: string
  value: number
  ratio: number
  type: 'income' | 'expense'
}) {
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

function describe(income: number, expense: number): string {
  if (income === 0 && expense === 0) return 'Nothing recorded yet.'
  if (income === 0) return 'No income recorded this month.'
  const share = Math.round((expense / income) * 100)
  if (share > 100) return `You spent ${share - 100}% more than came in.`
  return `You spent ${share}% of what came in.`
}
