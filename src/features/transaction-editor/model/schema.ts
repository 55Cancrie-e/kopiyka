import { z } from 'zod'
import { isValidIsoDate } from '@/shared/lib/dates'
import { parseAmount } from '@/shared/lib/money'
import { messages, type ValidationTexts } from './messages'

export const NOTE_MAX_LENGTH = 120

/** The form's schema with its messages in one language. */
export const makeTransactionFormSchema = (text: ValidationTexts) =>
  z.object({
    type: z.enum(['income', 'expense']),
    amount: z
      .string()
      .trim()
      .min(1, text.amountMissing)
      .transform((value, ctx) => {
        const minor = parseAmount(value)
        if (minor === null) {
          ctx.addIssue({ code: 'custom', message: text.amountInvalid })
          return z.NEVER
        }
        return minor
      }),
    categoryId: z.string().min(1, text.categoryMissing),
    date: z.string().refine(isValidIsoDate, text.dateMissing),
    note: z.string().trim().max(NOTE_MAX_LENGTH, text.noteTooLong(NOTE_MAX_LENGTH)),
  })

export const transactionFormSchema = makeTransactionFormSchema(messages.en.validation)

/** What the form fields hold (amount is still a string). */
export type TransactionFormValues = z.input<typeof transactionFormSchema>
