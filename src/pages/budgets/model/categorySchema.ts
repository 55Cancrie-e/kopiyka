import { z } from 'zod'
import type { Category } from '@/entities/category'
import { parseAmount } from '@/shared/lib/money'
import { type CategoryValidationTexts, messages } from './messages'

/**
 * Builds the category form schema. Names must be unique within a type,
 * so the schema needs the existing categories. `text` is its messages in one language.
 */
export function createCategorySchema(
  existing: Category[],
  editingId?: string,
  text: CategoryValidationTexts = messages.en.validation,
) {
  return z
    .object({
      name: z.string().trim().min(1, text.nameMissing).max(30, text.nameTooLong),
      type: z.enum(['income', 'expense']),
      color: z.string().regex(/^#[0-9a-f]{6}$/i, text.colourMissing),
      // Kept as text here: it only matters for expense categories, see below.
      budget: z.string().trim(),
    })
    .superRefine((value, ctx) => {
      const taken = existing.some(
        (c) =>
          c.id !== editingId &&
          c.type === value.type &&
          c.name.toLowerCase() === value.name.toLowerCase(),
      )
      if (taken) {
        ctx.addIssue({
          code: 'custom',
          path: ['name'],
          message: text.nameTaken(value.type),
        })
      }

      // The limit field is hidden for income, so a leftover value there must not block saving.
      if (value.type === 'expense' && value.budget !== '' && parseAmount(value.budget) === null) {
        ctx.addIssue({
          code: 'custom',
          path: ['budget'],
          message: text.budgetInvalid,
        })
      }
    })
    .transform((value) => ({
      ...value,
      budget: value.type === 'expense' && value.budget !== '' ? parseAmount(value.budget) : null,
    }))
}

/** What the category form holds while editing: the budget is still the text the user typed. */
export type CategoryFormValues = z.input<ReturnType<typeof createCategorySchema>>
