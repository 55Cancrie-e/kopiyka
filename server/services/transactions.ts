import { and, asc, count, desc, eq, gte, inArray, like, lte, or, type SQL, sql } from 'drizzle-orm'
import { MAX_EXPORT, MAX_IMPORT, type TransactionPage } from '@contract/api'
import type { Transaction, TransactionInput } from '@contract/domain'
import { ApiError } from '@contract/errors'
import { PAGE_SIZE, type SortOrder, type TransactionFilters } from '@contract/filters'
import type { Db } from '../db/client'
import { categories, transactions } from '../db/schema'
import { FOREIGN_KEY_VIOLATION, isUuid, notFound, postgresCode } from '../lib/errors'

const toTransaction = (row: typeof transactions.$inferSelect): Transaction => ({
  id: row.id,
  type: row.type,
  amount: row.amount,
  categoryId: row.categoryId,
  date: row.date,
  note: row.note,
  createdAt: row.createdAt.toISOString(),
})

/** Newest first within equal values, like the app did when it sorted in the browser. */
const ORDER: Record<SortOrder, SQL[]> = {
  'date-desc': [desc(transactions.date), desc(transactions.createdAt), desc(transactions.seq)],
  'date-asc': [asc(transactions.date), asc(transactions.createdAt), asc(transactions.seq)],
  'amount-desc': [
    desc(transactions.amount),
    desc(transactions.date),
    desc(transactions.createdAt),
    desc(transactions.seq),
  ],
  'amount-asc': [
    asc(transactions.amount),
    desc(transactions.date),
    desc(transactions.createdAt),
    desc(transactions.seq),
  ],
}

/** `%` and `_` in a search are literal characters, not wildcards. */
const escapeLike = (value: string) => value.replace(/[\\%_]/g, (char) => `\\${char}`)

/**
 * The SQL conditions for a user's filters, with the same rules the page used to apply: a
 * category that is gone or does not match the type filter is ignored rather than emptying the
 * list, and search covers notes and category names in any case and alphabet.
 */
async function whereFor(db: Db, userId: string, filters: TransactionFilters) {
  const conditions: SQL[] = [eq(transactions.userId, userId)]
  if (filters.type !== 'all') conditions.push(eq(transactions.type, filters.type))

  if (filters.categoryId && isUuid(filters.categoryId)) {
    const [category] = await db
      .select({ id: categories.id, type: categories.type })
      .from(categories)
      .where(and(eq(categories.id, filters.categoryId), eq(categories.userId, userId)))
    if (category && (filters.type === 'all' || category.type === filters.type)) {
      conditions.push(eq(transactions.categoryId, category.id))
    }
  }
  if (filters.from) conditions.push(gte(transactions.date, filters.from))
  if (filters.to) conditions.push(lte(transactions.date, filters.to))
  if (filters.query) {
    const pattern = `%${escapeLike(filters.query.toLowerCase())}%`
    conditions.push(or(like(transactions.noteKey, pattern), like(categories.nameKey, pattern))!)
  }
  return and(...conditions)
}

/** One page of a user's transactions, plus the count and income / expense totals of all matches. */
export async function listTransactions(
  db: Db,
  userId: string,
  filters: TransactionFilters,
): Promise<TransactionPage> {
  const where = await whereFor(db, userId, filters)
  const [summary] = await db
    .select({
      total: count(),
      income:
        sql<number>`coalesce(sum(case when ${transactions.type} = 'income' then ${transactions.amount} end), 0)`.mapWith(
          Number,
        ),
      expense:
        sql<number>`coalesce(sum(case when ${transactions.type} = 'expense' then ${transactions.amount} end), 0)`.mapWith(
          Number,
        ),
    })
    .from(transactions)
    .innerJoin(categories, eq(categories.id, transactions.categoryId))
    .where(where)

  const total = summary?.total ?? 0
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const page = Math.min(Math.max(1, filters.page), pageCount)

  const rows = await db
    .select({ transaction: transactions })
    .from(transactions)
    .innerJoin(categories, eq(categories.id, transactions.categoryId))
    .where(where)
    .orderBy(...ORDER[filters.sort])
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE)

  return {
    items: rows.map((row) => toTransaction(row.transaction)),
    total,
    page,
    pageCount,
    totals: { income: summary?.income ?? 0, expense: summary?.expense ?? 0 },
  }
}

/**
 * Every match of the filters in the chosen order, for CSV export: up to 10,000 rows, plus one
 * more when more match, so the client can tell the file is cut short.
 */
export async function exportTransactions(
  db: Db,
  userId: string,
  filters: TransactionFilters,
): Promise<Transaction[]> {
  const rows = await db
    .select({ transaction: transactions })
    .from(transactions)
    .innerJoin(categories, eq(categories.id, transactions.categoryId))
    .where(await whereFor(db, userId, filters))
    .orderBy(...ORDER[filters.sort])
    .limit(MAX_EXPORT + 1)
  return rows.map((row) => toTransaction(row.transaction))
}

/** Creates a transaction in one of the user's categories of the same type. */
export async function createTransaction(
  db: Db,
  userId: string,
  input: TransactionInput,
): Promise<Transaction> {
  await assertCategories(db, userId, [input])
  const [row] = await db
    .insert(transactions)
    .values({ ...fields(input), userId })
    .returning()
    .catch(rethrowMissingCategory)
  return toTransaction(row!)
}

/** Updates one of the user's transactions. */
export async function updateTransaction(
  db: Db,
  userId: string,
  id: string,
  input: TransactionInput,
): Promise<Transaction> {
  await findOwned(db, userId, id)
  await assertCategories(db, userId, [input])
  const [row] = await db
    .update(transactions)
    .set(fields(input))
    .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
    .returning()
    .catch(rethrowMissingCategory)
  return toTransaction(row!)
}

/** Deletes one of the user's transactions. */
export async function deleteTransaction(db: Db, userId: string, id: string): Promise<void> {
  await findOwned(db, userId, id)
  await db.delete(transactions).where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
}

/** Adds many transactions in one statement: all of them, or none if any row is invalid. */
export async function importTransactions(
  db: Db,
  userId: string,
  inputs: TransactionInput[],
): Promise<{ imported: number }> {
  if (inputs.length > MAX_IMPORT) {
    throw new ApiError(
      400,
      'validation_error',
      `Import at most ${MAX_IMPORT.toLocaleString('en-US')} rows at a time.`,
    )
  }
  if (inputs.length === 0) return { imported: 0 }
  await assertCategories(db, userId, inputs)
  await db
    .insert(transactions)
    .values(inputs.map((input) => ({ ...fields(input), userId })))
    .catch(rethrowMissingCategory)
  return { imported: inputs.length }
}

function fields(input: TransactionInput) {
  return {
    type: input.type,
    amount: input.amount,
    categoryId: input.categoryId,
    date: input.date,
    note: input.note,
    noteKey: input.note.toLowerCase(),
  }
}

async function findOwned(db: Db, userId: string, id: string) {
  if (!isUuid(id)) throw notFound('transaction')
  const [row] = await db
    .select({ id: transactions.id })
    .from(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
  if (!row) throw notFound('transaction')
}

/** Every input must use one of the user's own categories, of the same type as the input. */
async function assertCategories(
  db: Db,
  userId: string,
  inputs: Pick<TransactionInput, 'categoryId' | 'type'>[],
) {
  const ids = [...new Set(inputs.map((input) => input.categoryId))]
  const owned = ids.every(isUuid)
    ? await db
        .select({ id: categories.id, type: categories.type })
        .from(categories)
        .where(and(eq(categories.userId, userId), inArray(categories.id, ids)))
    : []
  const types = new Map(owned.map((category) => [category.id, category.type]))
  if (inputs.some((input) => types.get(input.categoryId) !== input.type)) throw wrongCategory()
}

const wrongCategory = () =>
  new ApiError(400, 'validation_error', 'Choose one of your categories of the same type.')

/** The category can be deleted between the check above and the write; the foreign key catches it. */
function rethrowMissingCategory(error: unknown): never {
  if (postgresCode(error) === FOREIGN_KEY_VIOLATION) throw wrongCategory()
  throw error
}
