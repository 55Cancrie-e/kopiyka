import { Pie, PieChart, Tooltip } from 'recharts'
import type { CategorySpending } from '@/entities/transaction'
import { formatMoney } from '@/shared/lib/money'
import { useCurrency } from '@/shared/preferences'
import { tooltipStyle } from '../lib/chartStyles'

/** Share of the month's expenses by category, in each category's colour. */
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
