import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import type { Category } from '@/entities/category'
import {
  type Transaction,
  type TransactionInput,
  useDeleteTransaction,
  useSaveTransaction,
} from '@/entities/transaction'
import { useErrorText, useT } from '@/shared/i18n'
import { describedBy } from '@/shared/lib/a11y'
import { AmountInput } from '@/shared/ui/AmountInput'
import { Button } from '@/shared/ui/Button'
import { Field } from '@/shared/ui/Field'
import { Input } from '@/shared/ui/Input'
import { SegmentedControl } from '@/shared/ui/SegmentedControl'
import { Select } from '@/shared/ui/Select'
import { toFormValues } from '../lib/toFormValues'
import { messages } from '../model/messages'
import {
  makeTransactionFormSchema,
  NOTE_MAX_LENGTH,
  type TransactionFormValues,
} from '../model/schema'

interface TransactionFormProps {
  transaction?: Transaction | null
  categories: Category[]
  /** Called after a successful save or delete, and on Cancel. */
  onDone: () => void
}

/**
 * Add or edit one transaction. Switching the type clears the category, because categories
 * belong to a type. Delete asks for a second click instead of a separate confirm dialog.
 */
export function TransactionForm({ transaction, categories, onDone }: TransactionFormProps) {
  const save = useSaveTransaction()
  const remove = useDeleteTransaction()
  const t = useT(messages)
  const errorText = useErrorText()
  const schema = useMemo(() => makeTransactionFormSchema(t.validation), [t])
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<TransactionFormValues, unknown, TransactionInput>({
    resolver: zodResolver(schema),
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
            legend={t.type}
            hideLegend
            value={field.value}
            onChange={(value) => {
              field.onChange(value)
              setValue('categoryId', '')
            }}
            options={[
              { value: 'expense', label: t.expense },
              { value: 'income', label: t.income },
            ]}
          />
        )}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.amount} htmlFor="amount" error={errors.amount?.message}>
          <Controller
            control={control}
            name="amount"
            render={({ field }) => (
              <AmountInput
                id="amount"
                placeholder={t.amountPlaceholder}
                data-autofocus
                aria-invalid={Boolean(errors.amount)}
                aria-describedby={describedBy('amount')}
                {...field}
              />
            )}
          />
        </Field>

        <Field label={t.date} htmlFor="date" error={errors.date?.message}>
          <Input
            id="date"
            type="date"
            aria-invalid={Boolean(errors.date)}
            aria-describedby={describedBy('date')}
            {...register('date')}
          />
        </Field>
      </div>

      <Field label={t.category} htmlFor="categoryId" error={errors.categoryId?.message}>
        <Select
          id="categoryId"
          aria-invalid={Boolean(errors.categoryId)}
          aria-describedby={describedBy('categoryId')}
          {...register('categoryId')}
        >
          <option value="">{t.chooseCategory}</option>
          {options.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>
      </Field>

      <Field label={t.note} htmlFor="note" error={errors.note?.message}>
        <Input
          id="note"
          maxLength={NOTE_MAX_LENGTH}
          placeholder={t.notePlaceholder}
          aria-invalid={Boolean(errors.note)}
          aria-describedby={describedBy('note')}
          {...register('note')}
        />
      </Field>

      {save.error && (
        <p role="alert" className="text-sm text-expense">
          {t.saveFailed(errorText(save.error))}
        </p>
      )}
      {remove.error && (
        <p role="alert" className="text-sm text-expense">
          {t.deleteFailed(errorText(remove.error))}
        </p>
      )}

      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        {transaction ? (
          <Button variant="danger" onClick={onDelete} disabled={remove.isPending}>
            {confirmingDelete ? t.confirmDelete : t.delete}
          </Button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button onClick={onDone}>{t.cancel}</Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>
            {save.isPending ? t.saving : transaction ? t.saveChanges : t.add}
          </Button>
        </div>
      </div>
    </form>
  )
}
