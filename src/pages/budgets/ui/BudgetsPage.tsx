import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { type CategoryWithUsage, useCategories } from '@/entities/category'
import { useMonthSummary } from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { currentMonth, formatMonth } from '@/shared/lib/dates'
import { Button } from '@/shared/ui/Button'
import { PageSkeleton } from '@/shared/ui/PageSkeleton'
import { QueryError } from '@/shared/ui/QueryError'
import { CategoryDialog } from './CategoryDialog'
import { CategoryName } from './CategoryName'
import { CategorySection } from './CategorySection'
import { EditCategoryButton } from './EditCategoryButton'
import { ExpenseRow } from './ExpenseRow'
import { messages } from '../model/messages'

type DialogState = { open: false } | { open: true; category: CategoryWithUsage | null }

/**
 * Expense categories with this month's spending against their limits, and income categories.
 * Categories are added, edited and deleted here.
 */
export function BudgetsPage() {
  const t = useT(messages)
  const categoriesQuery = useCategories()
  const [dialog, setDialog] = useState<DialogState>({ open: false })
  const month = currentMonth()
  const summaryQuery = useMonthSummary(month)

  const categories = useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data])
  const spentThisMonth = useMemo(
    () => new Map(summaryQuery.data?.byCategory.map((entry) => [entry.categoryId, entry.amount])),
    [summaryQuery.data],
  )

  const failed = categoriesQuery.error ?? summaryQuery.error
  const editing = dialog.open ? dialog.category : null

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{t.title}</h1>
          <p className="mt-1 text-muted">{t.subtitle(formatMonth(month))}</p>
        </div>
        <Button variant="primary" onClick={() => setDialog({ open: true, category: null })}>
          <Plus className="size-4" aria-hidden />
          {t.addCategory}
        </Button>
      </div>

      {failed ? (
        <QueryError
          error={failed}
          onRetry={() => {
            void categoriesQuery.refetch()
            void summaryQuery.refetch()
          }}
        />
      ) : categoriesQuery.isPending || summaryQuery.isPending ? (
        <PageSkeleton />
      ) : (
        <>
          <CategorySection title={t.expenses}>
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

          <CategorySection title={t.income}>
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
        inUse={(editing?.transactionCount ?? 0) > 0}
        onClose={() => setDialog({ open: false })}
      />
    </div>
  )
}
