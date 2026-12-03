import { zodResolver } from '@hookform/resolvers/zod'
import { Check } from 'lucide-react'
import { useMemo } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import {
  type Category,
  CATEGORY_COLORS,
  type CategoryInput,
  useDeleteCategory,
  useSaveCategory,
} from '@/entities/category'
import { useErrorText, useT } from '@/shared/i18n'
import { describedBy } from '@/shared/lib/a11y'
import { cn } from '@/shared/lib/cn'
import { toAmountInput } from '@/shared/lib/money'
import { AmountInput } from '@/shared/ui/AmountInput'
import { Button } from '@/shared/ui/Button'
import { Field } from '@/shared/ui/Field'
import { Input } from '@/shared/ui/Input'
import { SegmentedControl } from '@/shared/ui/SegmentedControl'
import { createCategorySchema, type CategoryFormValues } from '../model/categorySchema'
import { messages } from '../model/messages'

interface CategoryFormProps {
  category?: Category | null
  categories: Category[]
  /** A category with transactions can't switch between income and expense. */
  inUse: boolean
  /** Called after a successful save or delete, and on Cancel. */
  onDone: () => void
}

/**
 * Name, type, colour and monthly limit of a category. The limit only exists for expenses.
 * Deleting fails with the server's explanation while transactions still use the category.
 */
export function CategoryForm({ category, categories, inUse, onDone }: CategoryFormProps) {
  const t = useT(messages)
  const errorText = useErrorText()
  const save = useSaveCategory()
  const remove = useDeleteCategory()
  const schema = useMemo(
    () => createCategorySchema(categories, category?.id, t.validation),
    [categories, category, t],
  )

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CategoryFormValues, unknown, CategoryInput>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: category?.name ?? '',
      type: category?.type ?? 'expense',
      color: category?.color ?? CATEGORY_COLORS[0],
      budget: category?.budget ? toAmountInput(category.budget) : '',
    },
  })

  const type = useWatch({ control, name: 'type' })

  const onSubmit = handleSubmit((input) => {
    save.mutate({ id: category?.id, input }, { onSuccess: onDone })
  })

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Field label={t.name} htmlFor="category-name" error={errors.name?.message}>
        <Input
          id="category-name"
          data-autofocus
          autoComplete="off"
          maxLength={30}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={describedBy('category-name')}
          {...register('name')}
        />
      </Field>

      <Controller
        control={control}
        name="type"
        render={({ field }) => (
          <SegmentedControl
            name="category-type"
            legend={t.usedFor}
            value={field.value}
            onChange={field.onChange}
            disabled={inUse}
            options={[
              { value: 'expense', label: t.expenses },
              { value: 'income', label: t.income },
            ]}
          />
        )}
      />
      {inUse && (
        <p className="-mt-2 text-sm text-muted">{category && t.typeLocked(category.type)}</p>
      )}

      <Controller
        control={control}
        name="color"
        render={({ field }) => (
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-sm font-medium">{t.colour}</legend>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_COLORS.map((color) => (
                <label
                  key={color}
                  className={cn(
                    'grid size-8 cursor-pointer place-items-center rounded-full ring-offset-2 ring-offset-surface has-focus-visible:ring-2 has-focus-visible:ring-brass',
                    field.value === color && 'ring-2 ring-ink',
                  )}
                  style={{ background: color }}
                >
                  <input
                    type="radio"
                    name="category-color"
                    value={color}
                    checked={field.value === color}
                    onChange={() => field.onChange(color)}
                    className="sr-only"
                    aria-label={color}
                  />
                  {field.value === color && <Check className="size-4 text-white" aria-hidden />}
                </label>
              ))}
            </div>
          </fieldset>
        )}
      />

      {type === 'expense' && (
        <Field
          label={t.monthlyLimit}
          htmlFor="category-budget"
          error={errors.budget?.message}
          hint={t.limitHint}
        >
          <Controller
            control={control}
            name="budget"
            render={({ field }) => (
              <AmountInput
                id="category-budget"
                placeholder={t.noLimit}
                aria-invalid={Boolean(errors.budget)}
                aria-describedby={describedBy('category-budget')}
                {...field}
              />
            )}
          />
        </Field>
      )}

      {(save.error ?? remove.error) && (
        <p role="alert" className="text-sm text-expense">
          {errorText(save.error ?? remove.error)}
        </p>
      )}

      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        {category ? (
          <Button
            variant="danger"
            disabled={remove.isPending}
            onClick={() => remove.mutate(category.id, { onSuccess: onDone })}
          >
            {t.deleteCategory}
          </Button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button onClick={onDone}>{t.cancel}</Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>
            {save.isPending ? t.saving : category ? t.saveChanges : t.addCategory}
          </Button>
        </div>
      </div>
    </form>
  )
}
