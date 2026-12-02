import { and, eq, gte, lte, sql } from 'drizzle-orm'
import type { MonthSummary, MonthTotals } from '@contract/api'
import { daysInMonth, isValidMonth, shiftMonth } from '@contract/dates'
import { ApiError } from '@contract/errors'
import type { Db } from '../db/client'
import { transactions } from '../db/schema'
import { summarizeMonth } from '../lib/stats'
import { listCategories } from './categories'

const lastDay = (month: string) => `${month}-${String(daysInMonth(month)).padStart(2, '0')}`

function assertMonth(month: string) {
  if (!isValidMonth(month)) {
    throw new ApiError(400, 'validation_error', 'Use a month in YYYY-MM form.')
  }
}

/** Totals, spending by category and day, and budget progress for one of the user's months. */
export async function monthSummary(db: Db, userId: string, month: string): Promise<MonthSummary> {
  assertMonth(month)
  const rows = await db
    .select()
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, userId),
        gte(transactions.date, `${month}-01`),
        lte(transactions.date, lastDay(month)),
      ),
    )
  const inMonth = rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }))
  return summarizeMonth(inMonth, await listCategories(db, userId), month)
}

/** Income and expenses for `count` months ending with `end`, oldest first; empty months are zeros. */
export async function monthlyTrend(
  db: Db,
  userId: string,
  end: string,
  count = 6,
): Promise<MonthTotals[]> {
  assertMonth(end)
  const start = shiftMonth(end, -(count - 1))
  const month = sql<string>`to_char(${transactions.date}, 'YYYY-MM')`
  const rows = await db
    .select({
      month,
      type: transactions.type,
      total: sql<number>`sum(${transactions.amount})`.mapWith(Number),
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, userId),
        gte(transactions.date, `${start}-01`),
        lte(transactions.date, lastDay(end)),
      ),
    )
    .groupBy(month, transactions.type)

  return Array.from({ length: count }, (_, i) => {
    const key = shiftMonth(start, i)
    const total = (type: 'income' | 'expense') =>
      rows.find((row) => row.month === key && row.type === type)?.total ?? 0
    return { month: key, income: total('income'), expense: total('expense') }
  })
}
