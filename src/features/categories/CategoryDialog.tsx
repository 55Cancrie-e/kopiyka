import { zodResolver } from '@hookform/resolvers/zod'
import { Check } from 'lucide-react'
import { useMemo } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import type { Category, CategoryInput } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { toAmountInput } from '@/shared/lib/money'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { describedBy } from '@/shared/lib/a11y'
import { Field } from '@/shared/ui/Field'
import { Input } from '@/shared/ui/Input'
import { SegmentedControl } from '@/shared/ui/SegmentedControl'
import { useDeleteCategory, useSaveCategory } from './queries'
import { CATEGORY_COLORS, createCategorySchema, type CategoryFormValues } from './schema'

interface CategoryDialogProps {
  open: boolean
  onClose: () => void
  category?: Category | null
  categories: Category[]
  /** A category with transactions can't switch between income and expense. */
  inUse: boolean
}

export function CategoryDialog({
  open,
  onClose,
  category,
  categories,
  inUse,
}: CategoryDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} title={category ? 'Edit category' : 'Add category'}>
      <CategoryForm category={category} categories={categories} inUse={inUse} onDone={onClose} />
    </Dialog>
  )
}

function CategoryForm({
  category,
  categories,
  inUse,
  onDone,
}: Omit<CategoryDialogProps, 'open' | 'onClose'> & { onDone: () => void }) {
  const save = useSaveCategory()
  const remove = useDeleteCategory()
  const schema = useMemo(
    () => createCategorySchema(categories, category?.id),
    [categories, category],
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
      <Field label="Name" htmlFor="category-name" error={errors.name?.message}>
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
            legend="Used for"
            value={field.value}
            onChange={field.onChange}
            disabled={inUse}
            options={[
              { value: 'expense', label: 'Expenses' },
              { value: 'income', label: 'Income' },
            ]}
          />
        )}
      />
      {inUse && (
        <p className="-mt-2 text-sm text-muted">
          This category has transactions, so it stays {category?.type}.
        </p>
      )}

      <Controller
        control={control}
        name="color"
        render={({ field }) => (
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-sm font-medium">Colour</legend>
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
          label="Monthly limit"
          htmlFor="category-budget"
          error={errors.budget?.message}
          hint="Leave empty if you don't want a limit."
        >
          <Input
            id="category-budget"
            inputMode="decimal"
            autoComplete="off"
            placeholder="No limit"
            aria-invalid={Boolean(errors.budget)}
            aria-describedby={describedBy('category-budget')}
            {...register('budget')}
          />
        </Field>
      )}

      {(save.error ?? remove.error) && (
        <p role="alert" className="text-sm text-expense">
          {(save.error ?? remove.error)?.message}
        </p>
      )}

      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        {category ? (
          <Button
            variant="danger"
            disabled={remove.isPending}
            onClick={() => remove.mutate(category.id, { onSuccess: onDone })}
          >
            Delete category
          </Button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button onClick={onDone}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : category ? 'Save changes' : 'Add category'}
          </Button>
        </div>
      </div>
    </form>
  )
}
