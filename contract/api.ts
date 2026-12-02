import { z } from 'zod'
import { transactionSchema } from './domain'

/** Most rows one import may carry, and most rows one export returns. */
export const MAX_IMPORT = 5_000
export const MAX_EXPORT = 10_000

/** One page of the transactions list, with totals over every match (not just this page). */
export const transactionPageSchema = z.object({
  items: z.array(transactionSchema),
  total: z.number(),
  page: z.number(),
  pageCount: z.number(),
  totals: z.object({ income: z.number(), expense: z.number() }),
})
export type TransactionPage = z.infer<typeof transactionPageSchema>

/** One category's share of the month's expenses. */
export const categorySpendingSchema = z.object({
  categoryId: z.string(),
  name: z.string(),
  color: z.string(),
  amount: z.number(),
  /** Share of the month's expenses, 0..1. */
  share: z.number(),
})
export type CategorySpending = z.infer<typeof categorySpendingSchema>

/** Spending against the limit of one expense category. */
export const budgetProgressSchema = z.object({
  categoryId: z.string(),
  name: z.string(),
  color: z.string(),
  spent: z.number(),
  limit: z.number(),
  /** spent / limit. Can go above 1 when the budget is overspent. */
  ratio: z.number(),
})
export type BudgetProgress = z.infer<typeof budgetProgressSchema>

/** Everything the dashboard and budgets show for one month. Amounts are in minor units. */
export const monthSummarySchema = z.object({
  /** `YYYY-MM`: the month these numbers are for. */
  month: z.string(),
  income: z.number(),
  expense: z.number(),
  balance: z.number(),
  transactionCount: z.number(),
  byCategory: z.array(categorySpendingSchema),
  /** Expenses for every day of the month, day 1 first. */
  daily: z.array(z.object({ day: z.number(), amount: z.number() })),
  budgets: z.array(budgetProgressSchema),
})
export type MonthSummary = z.infer<typeof monthSummarySchema>

/** Income and expenses of one month, for the trend chart. */
export const monthTotalsSchema = z.object({
  month: z.string(),
  income: z.number(),
  expense: z.number(),
})
export type MonthTotals = z.infer<typeof monthTotalsSchema>

/** Who the current visitor is. Everyone starts as a guest; phase 3 adds members. */
export const sessionSchema = z.object({
  user: z.object({
    id: z.string(),
    kind: z.enum(['guest', 'member']),
    /** The account's email; null for a guest. */
    email: z.string().nullable(),
  }),
})
export type Session = z.infer<typeof sessionSchema>

/** How many rows an import added. */
export const importResultSchema = z.object({ imported: z.number() })

/** Every error the API can answer with. */
export const errorCodeSchema = z.enum([
  'no_session',
  'forbidden',
  'validation_error',
  'not_found',
  'duplicate_name',
  'type_locked',
  'category_in_use',
  'database_not_configured',
  'internal_error',
  'invalid_credentials',
  'email_taken',
  'too_many_attempts',
  'already_member',
  'not_member',
])
export type ErrorCode = z.infer<typeof errorCodeSchema>

/** The body of every non-2xx API response. */
export const apiErrorBodySchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.record(z.string(), z.unknown()).optional(),
  }),
})
export type ApiErrorBody = z.infer<typeof apiErrorBodySchema>
