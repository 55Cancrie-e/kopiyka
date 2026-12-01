import type { Category } from '@/entities/category'
import type { Transaction } from '@/entities/transaction'
import { Dialog } from '@/shared/ui/Dialog'
import { TransactionForm } from './TransactionForm'

interface TransactionDialogProps {
  open: boolean
  onClose: () => void
  /** Pass a transaction to edit it, or leave empty to add a new one. */
  transaction?: Transaction | null
  categories: Category[]
}

/** The add / edit transaction dialog. Used from the dashboard and the transactions page. */
export function TransactionDialog({
  open,
  onClose,
  transaction,
  categories,
}: TransactionDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={transaction ? 'Edit transaction' : 'Add transaction'}
    >
      <TransactionForm transaction={transaction} categories={categories} onDone={onClose} />
    </Dialog>
  )
}
