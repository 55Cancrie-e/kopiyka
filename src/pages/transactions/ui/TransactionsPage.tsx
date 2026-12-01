import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useCategories } from '@/entities/category'
import { type Transaction, useTransactions } from '@/entities/transaction'
import { TransactionDialog } from '@/features/transaction-editor'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { Money } from '@/shared/ui/Money'
import { PageSkeleton } from '@/shared/ui/PageSkeleton'
import { QueryError } from '@/shared/ui/QueryError'
import { applyFilters, hasActiveFilters, paginate } from '../model/filters'
import { useTransactionFilters } from '../model/useTransactionFilters'
import { CsvActions } from './CsvActions'
import { TransactionFiltersBar } from './TransactionFiltersBar'
import { TransactionsPagination } from './TransactionsPagination'
import { TransactionTable } from './TransactionTable'

type DialogState = { open: false } | { open: true; transaction: Transaction | null }

/**
 * Every transaction with filters in the address bar, totals for what is shown, CSV import and
 * export, and paging. Clicking a row opens it for editing.
 */
export function TransactionsPage() {
  const transactionsQuery = useTransactions()
  const categoriesQuery = useCategories()
  const { filters, update, reset } = useTransactionFilters()
  const [dialog, setDialog] = useState<DialogState>({ open: false })

  const categories = useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data])
  const categoriesById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])

  const filtered = useMemo(
    () => applyFilters(transactionsQuery.data ?? [], filters, categoriesById),
    [transactionsQuery.data, filters, categoriesById],
  )
  const page = paginate(filtered, filters.page)

  const totals = useMemo(() => {
    let income = 0
    let expense = 0
    for (const t of filtered) {
      if (t.type === 'income') income += t.amount
      else expense += t.amount
    }
    return { income, expense }
  }, [filtered])

  const failed = transactionsQuery.error ?? categoriesQuery.error

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">Transactions</h1>
        <div className="flex flex-wrap gap-2">
          <CsvActions
            transactions={filtered}
            categories={categories}
            categoriesById={categoriesById}
            canImport={categoriesQuery.isSuccess}
          />
          <Button variant="primary" onClick={() => setDialog({ open: true, transaction: null })}>
            <Plus className="size-4" aria-hidden />
            Add transaction
          </Button>
        </div>
      </div>

      <TransactionFiltersBar
        filters={filters}
        categories={categories}
        onChange={update}
        onReset={reset}
      />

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
      ) : filtered.length === 0 ? (
        hasActiveFilters(filters) ? (
          <EmptyState
            title="Nothing matches these filters"
            action={<Button onClick={reset}>Clear filters</Button>}
          >
            Try a wider date range or a different search.
          </EmptyState>
        ) : (
          <EmptyState
            title="No transactions yet"
            action={
              <Button
                variant="primary"
                onClick={() => setDialog({ open: true, transaction: null })}
              >
                Add your first transaction
              </Button>
            }
          >
            Add what you earn and spend, or import a CSV file.
          </EmptyState>
        )
      ) : (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-sm">
            <p className="text-muted">
              {filtered.length} {filtered.length === 1 ? 'transaction' : 'transactions'}
            </p>
            <p className="flex gap-4">
              {filters.type !== 'expense' && (
                <span>
                  In <Money value={totals.income} tone="income" className="font-medium" />
                </span>
              )}
              {filters.type !== 'income' && (
                <span>
                  Out <Money value={totals.expense} tone="expense" className="font-medium" />
                </span>
              )}
            </p>
          </div>

          <TransactionTable
            transactions={page.items}
            categoriesById={categoriesById}
            onEdit={(transaction) => setDialog({ open: true, transaction })}
          />

          {page.pageCount > 1 && (
            <TransactionsPagination
              page={page.page}
              pageCount={page.pageCount}
              total={filtered.length}
              onChange={(next) => update({ page: next })}
            />
          )}
        </>
      )}

      <TransactionDialog
        open={dialog.open}
        transaction={dialog.open ? dialog.transaction : null}
        categories={categories}
        onClose={() => setDialog({ open: false })}
      />
    </div>
  )
}
