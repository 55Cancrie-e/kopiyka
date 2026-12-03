import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'
import type { MonthTotals } from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { formatShortMonth } from '@/shared/lib/dates'
import { formatCompactMoney, formatMoney } from '@/shared/lib/money'
import { useCurrency } from '@/shared/preferences'
import { axisProps, tooltipStyle } from '../lib/chartStyles'
import { messages } from './messages'

/** Income next to expenses for each of the last six months. */
export function MonthlyTrendChart({ data }: { data: MonthTotals[] }) {
  const currency = useCurrency()
  const t = useT(messages)
  return (
    <BarChart responsive style={{ width: '100%', height: 220 }} data={data} margin={{ left: -8 }}>
      <CartesianGrid vertical={false} stroke="var(--line)" />
      <XAxis dataKey="month" {...axisProps} tickFormatter={formatShortMonth} />
      <YAxis
        {...axisProps}
        width={56}
        tickFormatter={(value: number) => formatCompactMoney(value, currency)}
      />
      <Tooltip
        {...tooltipStyle}
        labelFormatter={(month) => formatShortMonth(String(month))}
        formatter={(value, name) => [
          formatMoney(Number(value), currency),
          name === 'income' ? t.cameIn : t.wentOut,
        ]}
      />
      <Bar
        dataKey="income"
        fill="var(--income)"
        radius={[3, 3, 0, 0]}
        maxBarSize={22}
        isAnimationActive={false}
      />
      <Bar
        dataKey="expense"
        fill="var(--expense)"
        radius={[3, 3, 0, 0]}
        maxBarSize={22}
        isAnimationActive={false}
      />
    </BarChart>
  )
}
