import { z } from 'zod'
import { isValidIsoDate } from './dates'

/** The largest amount the app accepts, in minor units (just under a billion hryvnias). */
export const MAX_AMOUNT = 99_999_999_999
export const NOTE_MAX_LENGTH = 120
export const CATEGORY_NAME_MAX_LENGTH = 30

const amount = z.number().int().min(1).max(MAX_AMOUNT)
const isoDate = z.string().refine(isValidIsoDate, 'Use a real date in YYYY-MM-DD form.')

/** Every transaction and category is one or the other. */
export const transactionTypeSchema = z.enum(['income', 'expense'])
export type TransactionType = z.infer<typeof transactionTypeSchema>

/** A spending or income category, as the API returns it. */
export const categorySchema = z.object({
  id: z.string(),
  name: z.string(),
  type: transactionTypeSchema,
  /** Hex colour used in charts and badges. */
  color: z.string(),
  /** Monthly spending limit in minor units. Only meaningful for expense categories. */
  budget: z.number().nullable(),
})
export type Category = z.infer<typeof categorySchema>

/** A category plus how many transactions use it (a used category cannot change type). */
export const categoryWithUsageSchema = categorySchema.extend({ transactionCount: z.number() })
export type CategoryWithUsage = z.infer<typeof categoryWithUsageSchema>

/** What the app sends to create or update a category; the API assigns `id`. */
export const categoryInputSchema = z.object({
  name: z.string().trim().min(1).max(CATEGORY_NAME_MAX_LENGTH),
  type: transactionTypeSchema,
  color: z.string().regex(/^#[0-9a-f]{6}$/i, 'Use a hex colour like #2f7d5b.'),
  budget: amount.nullable(),
})
export type CategoryInput = z.infer<typeof categoryInputSchema>

/** One income or expense entry, as the API returns it. */
export const transactionSchema = z.object({
  id: z.string(),
  type: transactionTypeSchema,
  /** Always positive, in minor units. The sign comes from `type`. */
  amount: z.number(),
  categoryId: z.string(),
  /** Local date, `YYYY-MM-DD`. */
  date: z.string(),
  note: z.string(),
  createdAt: z.string(),
})
export type Transaction = z.infer<typeof transactionSchema>

/** What the app sends to create or update a transaction; the API adds `id` and `createdAt`. */
export const transactionInputSchema = z.object({
  type: transactionTypeSchema,
  amount,
  categoryId: z.uuid(),
  date: isoDate,
  note: z.string().trim().max(NOTE_MAX_LENGTH),
})
export type TransactionInput = z.infer<typeof transactionInputSchema>
