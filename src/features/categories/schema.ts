import { z } from 'zod'
import type { Category } from '@/shared/api'
import { parseAmount } from '@/shared/lib/money'

export const CATEGORY_COLORS = [
  '#2f7d5b',
  '#3f8f9c',
  '#2f8fc0',
  '#5468b8',
  '#7d68b3',
  '#c24d86',
  '#c4573f',
  '#d08a2c',
  '#9c7443',
  '#8a9a3b',
] as const

/**
 * Builds the category form schema. Names must be unique within a type,
 * so the schema needs the existing categories.
 */
export function createCategorySchema(existing: Category[], editingId?: string) {
  return z
    .object({
      name: z
        .string()
        .trim()
        .min(1, 'Give the category a name.')
        .max(30, 'Keep it under 30 characters.'),
      type: z.enum(['income', 'expense']),
      color: z.string().regex(/^#[0-9a-f]{6}$/i, 'Pick a colour.'),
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
          message: `You already have an ${value.type} category with this name.`,
        })
      }

      // The limit field is hidden for income, so a leftover value there must not block saving.
      if (value.type === 'expense' && value.budget !== '' && parseAmount(value.budget) === null) {
        ctx.addIssue({
          code: 'custom',
          path: ['budget'],
          message: 'Enter a positive amount or leave it empty.',
        })
      }
    })
    .transform((value) => ({
      ...value,
      budget: value.type === 'expense' && value.budget !== '' ? parseAmount(value.budget) : null,
    }))
}

export type CategoryFormValues = z.input<ReturnType<typeof createCategorySchema>>
