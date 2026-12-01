import type { Transaction } from '@/entities/transaction'
import { todayIso } from '@/shared/lib/dates'
import { toAmountInput } from '@/shared/lib/money'
import type { TransactionFormValues } from '../model/schema'

/** The form's starting values: the transaction being edited, or an expense dated today. */
export function toFormValues(transaction?: Transaction | null): TransactionFormValues {
  if (!transaction) {
    return { type: 'expense', amount: '', categoryId: '', date: todayIso(), note: '' }
  }
  return {
    type: transaction.type,
    amount: toAmountInput(transaction.amount),
    categoryId: transaction.categoryId,
    date: transaction.date,
    note: transaction.note,
  }
}
