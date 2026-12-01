import { Pencil } from 'lucide-react'
import { type Category, CategoryDot } from '@/entities/category'
import type { Transaction } from '@/entities/transaction'
import { formatDate } from '@/shared/lib/dates'
import { Button } from '@/shared/ui/Button'
import { Money } from '@/shared/ui/Money'

interface Props {
  transactions: Transaction[]
  categoriesById: Map<string, Category>
  onEdit: (transaction: Transaction) => void
}

/** The transactions as a table. A row click or its pencil button opens the transaction for editing. */
export function TransactionTable({ transactions, categoriesById, onEdit }: Props) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-surface">
      <table className="w-full text-sm">
        <thead className="border-b border-line text-left text-muted">
          <tr>
            <th scope="col" className="px-3 py-3 font-medium sm:px-4">
              Date
            </th>
            <th scope="col" className="px-3 py-3 font-medium sm:px-4">
              Category
            </th>
            <th scope="col" className="hidden px-3 py-3 font-medium sm:px-4 md:table-cell">
              Note
            </th>
            <th scope="col" className="px-3 py-3 text-right font-medium sm:px-4">
              Amount
            </th>
            <th scope="col" className="w-12 px-2 py-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {transactions.map((transaction) => {
            const category = categoriesById.get(transaction.categoryId)
            return (
              <tr
                key={transaction.id}
                className="cursor-pointer hover:bg-sunken/60"
                onClick={() => onEdit(transaction)}
              >
                <td className="px-3 py-3 whitespace-nowrap text-muted sm:px-4">
                  {formatDate(transaction.date)}
                </td>
                <td className="px-3 py-3 sm:px-4">
                  <span className="flex items-center gap-2">
                    <CategoryDot color={category?.color ?? 'var(--muted)'} />
                    <span className="font-medium">{category?.name ?? 'Uncategorized'}</span>
                  </span>
                  {transaction.note && (
                    <span className="mt-0.5 block pl-4.5 text-muted md:hidden">
                      {transaction.note}
                    </span>
                  )}
                </td>
                <td className="hidden max-w-xs truncate px-3 py-3 text-muted sm:px-4 md:table-cell">
                  {transaction.note}
                </td>
                <td className="px-3 py-3 text-right font-medium whitespace-nowrap sm:px-4">
                  <Money value={transaction.amount} tone={transaction.type} />
                </td>
                <td className="px-2 py-2 text-right">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit ${category?.name ?? 'transaction'} on ${formatDate(transaction.date)}`}
                    onClick={(event) => {
                      event.stopPropagation()
                      onEdit(transaction)
                    }}
                  >
                    <Pencil className="size-4" aria-hidden />
                  </Button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
