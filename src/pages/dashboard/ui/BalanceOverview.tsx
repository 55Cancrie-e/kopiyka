import type { MonthSummary } from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/cn'
import { formatMoney } from '@/shared/lib/money'
import { useCurrency } from '@/shared/preferences'
import { describeBalance } from '../lib/describeBalance'
import { BalanceBar } from './BalanceBar'
import { messages } from './messages'

/** The month's balance, set large, with kopiyky as a quieter suffix. */
export function BalanceOverview({ summary }: { summary: MonthSummary }) {
  const currency = useCurrency()
  const t = useT(messages)
  const { income, expense, balance } = summary
  const formatted = formatMoney(balance, currency)
  // `₴34,087` + `.07`, or `34 087` + `,07` + ` ₴` in Ukrainian.
  const [, whole = formatted, fraction = '', suffix = ''] =
    /^(.*?)([.,]\d+)(\D*)$/.exec(formatted) ?? []
  const widest = Math.max(income, expense, 1)

  return (
    <section aria-label={t.balance} className="flex flex-col gap-6">
      <div>
        <p className="text-muted">{balance < 0 ? t.overspent : t.leftOver}</p>
        <p
          className={cn(
            'mt-1 text-6xl leading-none font-semibold tracking-tighter tabular-nums sm:text-7xl',
            balance < 0 && 'text-expense',
          )}
        >
          {whole}
          <span className="text-3xl tracking-tight text-muted sm:text-4xl">{fraction}</span>
          {suffix}
        </p>
        <p className="mt-3 text-muted">{describeBalance(income, expense, t.describe)}</p>
      </div>

      <dl className="grid max-w-xl gap-2.5">
        <BalanceBar label={t.cameIn} value={income} ratio={income / widest} type="income" />
        <BalanceBar label={t.wentOut} value={expense} ratio={expense / widest} type="expense" />
      </dl>
    </section>
  )
}
