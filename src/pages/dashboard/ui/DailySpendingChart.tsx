import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'
import type { MonthSummary } from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { formatShortMonth } from '@/shared/lib/dates'
import { formatCompactMoney, formatMoney } from '@/shared/lib/money'
import { useCurrency } from '@/shared/preferences'
import { axisProps, tooltipStyle } from '../lib/chartStyles'
import { messages } from './messages'

/** Expenses for each day of the month. */
export function DailySpendingChart({
  data,
  month,
}: {
  data: MonthSummary['daily']
  month: string
}) {
  const currency = useCurrency()
  const t = useT(messages)
  return (
    <BarChart responsive style={{ width: '100%', height: 220 }} data={data} margin={{ left: -8 }}>
      <CartesianGrid vertical={false} stroke="var(--line)" />
      <XAxis dataKey="day" {...axisProps} interval="preserveStartEnd" minTickGap={12} />
      <YAxis
        {...axisProps}
        width={56}
        tickFormatter={(value: number) => formatCompactMoney(value, currency)}
      />
      <Tooltip
        {...tooltipStyle}
        labelFormatter={(day) => t.dayLabel(formatShortMonth(month), String(day))}
        formatter={(value) => [formatMoney(Number(value), currency), t.spent]}
      />
      <Bar
        dataKey="amount"
        fill="var(--brass)"
        radius={[3, 3, 0, 0]}
        maxBarSize={18}
        isAnimationActive={false}
      />
    </BarChart>
  )
}
