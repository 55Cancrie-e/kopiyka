import { z } from 'zod'
import { isValidIsoDate } from '@/shared/lib/dates'
import { parseAmount } from '@/shared/lib/money'

export const NOTE_MAX_LENGTH = 120

export const transactionFormSchema = z.object({
  type: z.enum(['income', 'expense']),
  amount: z
    .string()
    .trim()
    .min(1, 'Enter an amount.')
    .transform((value, ctx) => {
      const minor = parseAmount(value)
      if (minor === null) {
        ctx.addIssue({ code: 'custom', message: 'Enter a positive amount, like 120.50.' })
        return z.NEVER
      }
      return minor
    }),
  categoryId: z.string().min(1, 'Choose a category.'),
  date: z.string().refine(isValidIsoDate, 'Pick a date.'),
  note: z
    .string()
    .trim()
    .max(NOTE_MAX_LENGTH, `Keep the note under ${NOTE_MAX_LENGTH} characters.`),
})

/** What the form fields hold (amount is still a string). */
export type TransactionFormValues = z.input<typeof transactionFormSchema>
