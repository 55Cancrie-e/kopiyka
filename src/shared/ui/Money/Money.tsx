import { cn } from '@/shared/lib/cn'
import { formatMoney } from '@/shared/lib/money'
import { useCurrency } from '@/shared/preferences'

/** How an amount reads: income gets `+` and green, expense gets `-` and red, neutral is plain. */
export type MoneyTone = 'income' | 'expense' | 'neutral'

interface MoneyProps {
  /** Minor units (kopiyky, cents). */
  value: number
  /** Adds a sign and a colour. Defaults to `neutral`. */
  tone?: MoneyTone
  className?: string
}

/** An amount in the user's chosen currency, with tabular digits so columns line up. */
export function Money({ value, tone = 'neutral', className }: MoneyProps) {
  const currency = useCurrency()
  const signed = tone === 'expense' ? -value : value
  return (
    <span
      className={cn(
        'tabular-nums',
        tone === 'income' && 'text-income',
        tone === 'expense' && 'text-expense',
        className,
      )}
    >
      {formatMoney(signed, currency, { signDisplay: tone === 'neutral' ? 'auto' : 'always' })}
    </span>
  )
}
