import { Pencil, Plus } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import type { Category } from '@/shared/api'
import { summarizeMonth } from '@/features/dashboard/stats'
import { useTransactions } from '@/features/transactions/queries'
import { cn } from '@/shared/lib/cn'
import { currentMonth, formatMonth } from '@/shared/lib/dates'
import { Button } from '@/shared/ui/Button'
import { PageSkeleton } from '@/shared/ui/PageSkeleton'
import { QueryError } from '@/shared/ui/QueryError'
import { Money } from '@/shared/ui/Money'
import { ProgressBar } from '@/shared/ui/ProgressBar'
import { CategoryDialog } from './CategoryDialog'
import { useCategories } from './queries'

type DialogState = { open: false } | { open: true; category: Category | null }

export function BudgetsPage() {
  const categoriesQuery = useCategories()
  const transactionsQuery = useTransactions()
  const [dialog, setDialog] = useState<DialogState>({ open: false })
  const month = currentMonth()

  const categories = useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data])
  const transactions = useMemo(() => transactionsQuery.data ?? [], [transactionsQuery.data])

  const spentThisMonth = useMemo(() => {
    const { byCategory } = summarizeMonth(transactions, categories, month)
    return new Map(byCategory.map((entry) => [entry.categoryId, entry.amount]))
  }, [transactions, categories, month])

  const usedCategoryIds = useMemo(
    () => new Set(transactions.map((transaction) => transaction.categoryId)),
    [transactions],
  )

  const failed = categoriesQuery.error ?? transactionsQuery.error
  const editing = dialog.open ? dialog.category : null

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Budgets</h1>
          <p className="mt-1 text-muted">Spending limits for {formatMonth(month)}.</p>
        </div>
        <Button variant="primary" onClick={() => setDialog({ open: true, category: null })}>
          <Plus className="size-4" aria-hidden />
          Add category
        </Button>
      </div>

      {failed ? (
        <QueryError
          error={failed}
          onRetry={() => {
            void categoriesQuery.refetch()
            void transactionsQuery.refetch()
          }}
        />
      ) : categoriesQuery.isPending || transactionsQuery.isPending ? (
        <PageSkeleton />
      ) : (
        <>
          <CategorySection title="Expenses">
            {categories
              .filter((category) => category.type === 'expense')
              .map((category) => (
                <ExpenseRow
                  key={category.id}
                  category={category}
                  spent={spentThisMonth.get(category.id) ?? 0}
                  onEdit={() => setDialog({ open: true, category })}
                />
              ))}
          </CategorySection>

          <CategorySection title="Income">
            {categories
              .filter((category) => category.type === 'income')
              .map((category) => (
                <li key={category.id} className="flex items-center gap-3 px-4 py-3">
                  <CategoryName category={category} />
                  <EditButton
                    category={category}
                    onClick={() => setDialog({ open: true, category })}
                  />
                </li>
              ))}
          </CategorySection>
        </>
      )}

      <CategoryDialog
        open={dialog.open}
        category={editing}
        categories={categories}
        inUse={editing ? usedCategoryIds.has(editing.id) : false}
        onClose={() => setDialog({ open: false })}
      />
    </div>
  )
}

function CategorySection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`section-${title}`} className="flex flex-col gap-3">
      <h2 id={`section-${title}`} className="text-lg font-semibold">
        {title}
      </h2>
      <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
        {children}
      </ul>
    </section>
  )
}

function CategoryName({ category }: { category: Category }) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2.5">
      <span
        aria-hidden
        className="size-3 shrink-0 rounded-full"
        style={{ background: category.color }}
      />
      <span className="truncate font-medium">{category.name}</span>
    </span>
  )
}

function EditButton({ category, onClick }: { category: Category; onClick: () => void }) {
  return (
    <Button variant="ghost" size="icon" aria-label={`Edit ${category.name}`} onClick={onClick}>
      <Pencil className="size-4" aria-hidden />
    </Button>
  )
}

function ExpenseRow({
  category,
  spent,
  onEdit,
}: {
  category: Category
  spent: number
  onEdit: () => void
}) {
  const limit = category.budget
  const ratio = limit ? spent / limit : 0
  const left = limit ? limit - spent : 0

  return (
    <li className="flex flex-col gap-2.5 px-4 py-3">
      <div className="flex items-center gap-3">
        <CategoryName category={category} />
        <span className="text-sm text-muted">
          <Money value={spent} className="font-medium text-ink" />
          {limit ? (
            <>
              {' '}
              of <Money value={limit} />
            </>
          ) : (
            ' spent, no limit'
          )}
        </span>
        <EditButton category={category} onClick={onEdit} />
      </div>
      {limit ? (
        <div className="flex items-center gap-3 pr-12">
          <ProgressBar
            value={ratio}
            color={category.color}
            label={`${category.name} budget used`}
            className="flex-1"
          />
          <span
            className={cn(
              'w-32 shrink-0 text-right text-sm',
              ratio > 1 ? 'text-expense' : 'text-muted',
            )}
          >
            {left >= 0 ? (
              <>
                <Money value={left} /> left
              </>
            ) : (
              <>
                <Money value={-left} /> over
              </>
            )}
          </span>
        </div>
      ) : null}
    </li>
  )
}
