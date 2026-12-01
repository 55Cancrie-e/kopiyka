import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import type { Category } from '@/entities/category'
import {
  type Transaction,
  type TransactionInput,
  useDeleteTransaction,
  useSaveTransaction,
} from '@/entities/transaction'
import { todayIso } from '@/shared/lib/dates'
import { toAmountInput } from '@/shared/lib/money'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { describedBy } from '@/shared/lib/a11y'
import { Field } from '@/shared/ui/Field'
import { Input } from '@/shared/ui/Input'
import { SegmentedControl } from '@/shared/ui/SegmentedControl'
import { Select } from '@/shared/ui/Select'
import { NOTE_MAX_LENGTH, transactionFormSchema, type TransactionFormValues } from './schema'

interface TransactionDialogProps {
  open: boolean
  onClose: () => void
  /** Pass a transaction to edit it, or leave empty to add a new one. */
  transaction?: Transaction | null
  categories: Category[]
}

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

function toFormValues(transaction?: Transaction | null): TransactionFormValues {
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

function TransactionForm({
  transaction,
  categories,
  onDone,
}: {
  transaction?: Transaction | null
  categories: Category[]
  onDone: () => void
}) {
  const save = useSaveTransaction()
  const remove = useDeleteTransaction()
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<TransactionFormValues, unknown, TransactionInput>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: toFormValues(transaction),
  })

  const type = useWatch({ control, name: 'type' })
  const options = categories.filter((category) => category.type === type)

  const onSubmit = handleSubmit((input) => {
    save.mutate({ id: transaction?.id, input }, { onSuccess: onDone })
  })

  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const onDelete = () => {
    if (!transaction) return
    if (!confirmingDelete) {
      setConfirmingDelete(true)
      return
    }
    // The row leaves the list straight away (optimistic update); the dialog closes once
    // the delete is confirmed, so a failure can still be shown here.
    remove.mutate(transaction.id, { onSuccess: onDone })
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Controller
        control={control}
        name="type"
        render={({ field }) => (
          <SegmentedControl
            name="type"
            legend="Type"
            hideLegend
            value={field.value}
            onChange={(value) => {
              field.onChange(value)
              setValue('categoryId', '')
            }}
            options={[
              { value: 'expense', label: 'Expense' },
              { value: 'income', label: 'Income' },
            ]}
          />
        )}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Amount" htmlFor="amount" error={errors.amount?.message}>
          <Input
            id="amount"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0.00"
            data-autofocus
            aria-invalid={Boolean(errors.amount)}
            aria-describedby={describedBy('amount')}
            {...register('amount')}
          />
        </Field>

        <Field label="Date" htmlFor="date" error={errors.date?.message}>
          <Input
            id="date"
            type="date"
            aria-invalid={Boolean(errors.date)}
            aria-describedby={describedBy('date')}
            {...register('date')}
          />
        </Field>
      </div>

      <Field label="Category" htmlFor="categoryId" error={errors.categoryId?.message}>
        <Select
          id="categoryId"
          aria-invalid={Boolean(errors.categoryId)}
          aria-describedby={describedBy('categoryId')}
          {...register('categoryId')}
        >
          <option value="">Choose a category</option>
          {options.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Note" htmlFor="note" error={errors.note?.message}>
        <Input
          id="note"
          maxLength={NOTE_MAX_LENGTH}
          placeholder="What was it for?"
          aria-invalid={Boolean(errors.note)}
          aria-describedby={describedBy('note')}
          {...register('note')}
        />
      </Field>

      {save.error && (
        <p role="alert" className="text-sm text-expense">
          Couldn't save: {save.error.message}
        </p>
      )}
      {remove.error && (
        <p role="alert" className="text-sm text-expense">
          Couldn't delete: {remove.error.message}
        </p>
      )}

      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        {transaction ? (
          <Button variant="danger" onClick={onDelete} disabled={remove.isPending}>
            {confirmingDelete ? 'Click again to delete' : 'Delete'}
          </Button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button onClick={onDone}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : transaction ? 'Save changes' : 'Add transaction'}
          </Button>
        </div>
      </div>
    </form>
  )
}
