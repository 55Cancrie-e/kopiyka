import type { TransactionType } from '@/shared/api'
import { useCurrency } from '@/shared/settings/store'
import { cn } from '@/shared/lib/cn'
import { formatMoney } from '@/shared/lib/money'

interface MoneyProps {
  /** Minor units. */
  value: number
  /** When set, the amount gets a sign and a colour. */
  type?: TransactionType
  className?: string
}

export function Money({ value, type, className }: MoneyProps) {
  const currency = useCurrency()
  const signed = type === 'expense' ? -value : value
  return (
    <span
      className={cn(
        'tabular-nums',
        type === 'income' && 'text-income',
        type === 'expense' && 'text-expense',
        className,
      )}
    >
      {formatMoney(signed, currency, { signDisplay: type ? 'always' : 'auto' })}
    </span>
  )
}
