import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { type Category, useCategories } from '@/entities/category'
import { summarizeMonth, useTransactions } from '@/entities/transaction'
import { currentMonth, formatMonth } from '@/shared/lib/dates'
import { Button } from '@/shared/ui/Button'
import { PageSkeleton } from '@/shared/ui/PageSkeleton'
import { QueryError } from '@/shared/ui/QueryError'
import { CategoryDialog } from './CategoryDialog'
import { CategoryName } from './CategoryName'
import { CategorySection } from './CategorySection'
import { EditCategoryButton } from './EditCategoryButton'
import { ExpenseRow } from './ExpenseRow'

type DialogState = { open: false } | { open: true; category: Category | null }

/**
 * Expense categories with this month's spending against their limits, and income categories.
 * Categories are added, edited and deleted here.
 */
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
                  <EditCategoryButton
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
