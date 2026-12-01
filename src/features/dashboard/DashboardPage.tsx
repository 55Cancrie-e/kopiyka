import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useCategories } from '@/features/categories/queries'
import { useTransactions } from '@/features/transactions/queries'
import { TransactionDialog } from '@/features/transactions/TransactionDialog'
import { currentMonth, formatMonth, isValidMonth, shiftMonth } from '@/shared/lib/dates'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { PageSkeleton } from '@/shared/ui/PageSkeleton'
import { QueryError } from '@/shared/ui/QueryError'
import { Money } from '@/shared/ui/Money'
import { ProgressBar } from '@/shared/ui/ProgressBar'
import { BalanceOverview } from './BalanceOverview'
import { CategoryDonut, DailySpendingChart, MonthlyTrendChart } from './charts'
import { monthlyTotals, summarizeMonth, type MonthSummary } from './stats'

const TOP_CATEGORIES = 6

export function DashboardPage() {
  const [params, setParams] = useSearchParams()
  const thisMonth = currentMonth()
  const requested = params.get('month') ?? ''
  const month = isValidMonth(requested) && requested <= thisMonth ? requested : thisMonth

  const transactionsQuery = useTransactions()
  const categoriesQuery = useCategories()
  const [adding, setAdding] = useState(false)

  const transactions = useMemo(() => transactionsQuery.data ?? [], [transactionsQuery.data])
  const categories = useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data])
  const summary = useMemo(
    () => summarizeMonth(transactions, categories, month),
    [transactions, categories, month],
  )
  const trend = useMemo(() => monthlyTotals(transactions, month), [transactions, month])

  const goTo = (target: string) =>
    setParams(target === thisMonth ? {} : { month: target }, { replace: true })

  const failed = transactionsQuery.error ?? categoriesQuery.error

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
            disabled={month >= thisMonth}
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
            void transactionsQuery.refetch()
            void categoriesQuery.refetch()
          }}
        />
      ) : transactionsQuery.isPending || categoriesQuery.isPending ? (
        <PageSkeleton />
      ) : (
        <>
          <BalanceOverview summary={summary} />

          {summary.transactionCount === 0 ? (
            <EmptyState
              title={`No transactions in ${formatMonth(month)}`}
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
                <figure aria-label={`Daily spending in ${formatMonth(month)}`}>
                  <DailySpendingChart data={summary.daily} month={month} />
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
        </>
      )}

      <TransactionDialog open={adding} categories={categories} onClose={() => setAdding(false)} />
    </div>
  )
}

function Panel({
  title,
  action,
  children,
}: {
  title: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

function SpendingBreakdown({ summary }: { summary: MonthSummary }) {
  const top = summary.byCategory.slice(0, TOP_CATEGORIES)
  const rest = summary.byCategory.slice(TOP_CATEGORIES)
  const restAmount = rest.reduce((sum, entry) => sum + entry.amount, 0)

  if (summary.byCategory.length === 0) {
    return <p className="text-sm text-muted">No expenses this month.</p>
  }

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
      <figure aria-label="Expenses by category" className="w-full max-w-[220px] shrink-0">
        <CategoryDonut data={summary.byCategory} />
      </figure>
      <ul className="flex w-full flex-col gap-2 text-sm">
        {top.map((entry) => (
          <li key={entry.categoryId} className="flex items-center gap-2.5">
            <span
              aria-hidden
              className="size-2.5 shrink-0 rounded-full"
              style={{ background: entry.color }}
            />
            <span className="min-w-0 flex-1 truncate">{entry.name}</span>
            <span className="w-10 text-right text-muted">{Math.round(entry.share * 100)}%</span>
            <Money value={entry.amount} className="shrink-0 text-right font-medium" />
          </li>
        ))}
        {restAmount > 0 && (
          <li className="flex items-center gap-2.5 text-muted">
            <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-line" />
            <span className="flex-1">
              {rest.length} more {rest.length === 1 ? 'category' : 'categories'}
            </span>
            <Money value={restAmount} className="shrink-0 text-right" />
          </li>
        )}
      </ul>
    </div>
  )
}

function BudgetList({ budgets }: { budgets: MonthSummary['budgets'] }) {
  if (budgets.length === 0) {
    return (
      <p className="text-sm text-muted">
        No limits set.{' '}
        <Link to="/budgets" className="font-medium text-ink underline underline-offset-4">
          Add a monthly limit
        </Link>{' '}
        to a category to track it here.
      </p>
    )
  }

  return (
    <ul className="flex flex-col gap-4">
      {budgets.map((budget) => (
        <li key={budget.categoryId} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="font-medium">{budget.name}</span>
            <span className={budget.ratio > 1 ? 'text-expense' : 'text-muted'}>
              <Money value={budget.spent} /> of <Money value={budget.limit} />
            </span>
          </div>
          <ProgressBar
            value={budget.ratio}
            color={budget.color}
            label={`${budget.name}: ${Math.round(budget.ratio * 100)}% of the limit used`}
          />
        </li>
      ))}
    </ul>
  )
}
