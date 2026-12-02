import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useCategories } from '@/entities/category'
import { useMonthlyTrend, useMonthSummary } from '@/entities/transaction'
import { TransactionDialog } from '@/features/transaction-editor'
import { cn } from '@/shared/lib/cn'
import { formatMonth, shiftMonth } from '@/shared/lib/dates'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { PageSkeleton } from '@/shared/ui/PageSkeleton'
import { QueryError } from '@/shared/ui/QueryError'
import { useDashboardMonth } from '../model/useDashboardMonth'
import { BalanceOverview } from './BalanceOverview'
import { BudgetList } from './BudgetList'
import { DailySpendingChart } from './DailySpendingChart'
import { MonthlyTrendChart } from './MonthlyTrendChart'
import { Panel } from './Panel'
import { SpendingBreakdown } from './SpendingBreakdown'

/**
 * One month at a glance: balance, where the money went, daily spending, budgets and the
 * six-month trend. The month is in the address, so it can be bookmarked.
 */
export function DashboardPage() {
  const { month, isCurrentMonth, goTo } = useDashboardMonth()
  const summaryQuery = useMonthSummary(month)
  const trendQuery = useMonthlyTrend(month)
  const categoriesQuery = useCategories()
  const [adding, setAdding] = useState(false)

  const categories = categoriesQuery.data ?? []
  const summary = summaryQuery.data
  const trend = trendQuery.data ?? []
  const failed = summaryQuery.error ?? trendQuery.error ?? categoriesQuery.error
  // The previous month stays on screen while the next one loads, dimmed so it is not misread.
  const stale = summaryQuery.isPlaceholderData || trendQuery.isPlaceholderData

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Previous month"
            onClick={() => goTo(shiftMonth(month, -1))}
          >
            <ChevronLeft className="size-5" aria-hidden />
          </Button>
          <h1 className="min-w-44 text-center text-2xl font-semibold tracking-tight">
            {formatMonth(month)}
          </h1>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Next month"
            disabled={isCurrentMonth}
            onClick={() => goTo(shiftMonth(month, 1))}
          >
            <ChevronRight className="size-5" aria-hidden />
          </Button>
        </div>
        <Button variant="primary" onClick={() => setAdding(true)}>
          <Plus className="size-4" aria-hidden />
          Add transaction
        </Button>
      </div>

      {failed ? (
        <QueryError
          error={failed}
          onRetry={() => {
            void summaryQuery.refetch()
            void trendQuery.refetch()
            void categoriesQuery.refetch()
          }}
        />
      ) : !summary || trendQuery.isPending || categoriesQuery.isPending ? (
        <PageSkeleton />
      ) : (
        <div
          aria-busy={stale}
          className={cn(
            'flex flex-col gap-10 motion-safe:transition-opacity',
            stale && 'opacity-50',
          )}
        >
          <BalanceOverview summary={summary} />

          {summary.transactionCount === 0 ? (
            <EmptyState
              title={`No transactions in ${formatMonth(summary.month)}`}
              action={
                <Button variant="primary" onClick={() => setAdding(true)}>
                  Add transaction
                </Button>
              }
            >
              Charts and budgets show up once there is something to count.
            </EmptyState>
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              <Panel title="Where the money went">
                <SpendingBreakdown summary={summary} />
              </Panel>
              <Panel title="Spending by day">
                <figure aria-label={`Daily spending in ${formatMonth(summary.month)}`}>
                  <DailySpendingChart data={summary.daily} month={summary.month} />
                </figure>
              </Panel>
              <Panel
                title="Budgets"
                action={
                  <Link
                    to="/budgets"
                    className="text-sm font-medium text-muted underline-offset-4 hover:text-ink hover:underline"
                  >
                    Manage
                  </Link>
                }
              >
                <BudgetList budgets={summary.budgets} />
              </Panel>
              <Panel title="Last six months">
                <figure aria-label="Income and expenses over the last six months">
                  <MonthlyTrendChart data={trend} />
                </figure>
              </Panel>
            </div>
          )}
        </div>
      )}

      <TransactionDialog open={adding} categories={categories} onClose={() => setAdding(false)} />
    </div>
  )
}
