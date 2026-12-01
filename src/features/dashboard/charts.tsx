import { Bar, BarChart, CartesianGrid, Pie, PieChart, Tooltip, XAxis, YAxis } from 'recharts'
import { useCurrency } from '@/shared/preferences'
import { formatShortMonth } from '@/shared/lib/dates'
import { formatCompactMoney, formatMoney } from '@/shared/lib/money'
import type { CategorySpending, MonthSummary, MonthTotals } from '@/entities/transaction'

const tooltipStyle = {
  contentStyle: {
    background: 'var(--surface)',
    border: '1px solid var(--line)',
    borderRadius: 10,
    color: 'var(--ink)',
    fontSize: 13,
  },
  labelStyle: { color: 'var(--muted)', marginBottom: 2 },
  itemStyle: { color: 'var(--ink)', padding: 0 },
  cursor: { fill: 'var(--sunken)' },
}

const axisProps = {
  stroke: 'var(--muted)',
  tickLine: false,
  axisLine: false,
  fontSize: 12,
}

export function CategoryDonut({ data }: { data: CategorySpending[] }) {
  const currency = useCurrency()
  return (
    <PieChart responsive style={{ width: '100%', maxWidth: 220, aspectRatio: 1 }}>
      <Pie
        data={data.map((entry) => ({ ...entry, fill: entry.color }))}
        dataKey="amount"
        nameKey="name"
        innerRadius="62%"
        outerRadius="100%"
        paddingAngle={1}
        stroke="var(--surface)"
        strokeWidth={2}
        isAnimationActive={false}
      />
      <Tooltip {...tooltipStyle} formatter={(value) => formatMoney(Number(value), currency)} />
    </PieChart>
  )
}

export function DailySpendingChart({
  data,
  month,
}: {
  data: MonthSummary['daily']
  month: string
}) {
  const currency = useCurrency()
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
        labelFormatter={(day) => `${formatShortMonth(month)} ${day}`}
        formatter={(value) => [formatMoney(Number(value), currency), 'Spent']}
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

export function MonthlyTrendChart({ data }: { data: MonthTotals[] }) {
  const currency = useCurrency()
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
          name === 'income' ? 'Came in' : 'Went out',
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
