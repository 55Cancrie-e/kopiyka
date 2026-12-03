import { Pencil } from 'lucide-react'
import { type Category, CategoryDot } from '@/entities/category'
import type { Transaction } from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { formatDate } from '@/shared/lib/dates'
import { Button } from '@/shared/ui/Button'
import { Money } from '@/shared/ui/Money'
import { messages } from './messages'

interface Props {
  transactions: Transaction[]
  categoriesById: Map<string, Category>
  onEdit: (transaction: Transaction) => void
}

/** The transactions as a table. A row click or its pencil button opens the transaction for editing. */
export function TransactionTable({ transactions, categoriesById, onEdit }: Props) {
  const t = useT(messages)
  // relative: keeps the sr-only column label inside the scroll box, so the page never scrolls sideways.
  return (
    <div className="relative overflow-x-auto rounded-xl border border-line bg-surface">
      <table className="w-full text-sm">
        <thead className="border-b border-line text-left text-muted">
          <tr>
            <th scope="col" className="px-3 py-3 font-medium sm:px-4">
              {t.date}
            </th>
            <th scope="col" className="px-3 py-3 font-medium sm:px-4">
              {t.category}
            </th>
            <th scope="col" className="hidden px-3 py-3 font-medium sm:px-4 md:table-cell">
              {t.note}
            </th>
            <th scope="col" className="px-3 py-3 text-right font-medium sm:px-4">
              {t.amount}
            </th>
            <th scope="col" className="w-12 px-2 py-3">
              <span className="sr-only">{t.actions}</span>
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
                    <span className="font-medium">{category?.name ?? t.uncategorized}</span>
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
                    aria-label={t.edit(category?.name, formatDate(transaction.date))}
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
