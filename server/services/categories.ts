import { and, count, eq, ne } from 'drizzle-orm'
import type { Category, CategoryInput, CategoryWithUsage } from '@contract/domain'
import { ApiError } from '@contract/errors'
import type { Db } from '../db/client'
import { categories, transactions } from '../db/schema'
import { isUuid, notFound } from '../lib/errors'

const toCategory = (row: typeof categories.$inferSelect): Category => ({
  id: row.id,
  name: row.name,
  type: row.type,
  color: row.color,
  budget: row.budget,
})

/** Expense categories first, then by name, with how many transactions use each. */
export async function listCategories(db: Db, userId: string): Promise<CategoryWithUsage[]> {
  const rows = await db
    .select({ category: categories, transactionCount: count(transactions.id) })
    .from(categories)
    .leftJoin(transactions, eq(transactions.categoryId, categories.id))
    .where(eq(categories.userId, userId))
    .groupBy(categories.id)

  return rows
    .map((row) => ({ ...toCategory(row.category), transactionCount: row.transactionCount }))
    .sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name))
}

/** Creates a category. Names are unique per type, ignoring case. */
export async function createCategory(
  db: Db,
  userId: string,
  input: CategoryInput,
): Promise<Category> {
  await assertNameFree(db, userId, input)
  const [row] = await db
    .insert(categories)
    .values({ ...fields(input), userId })
    .returning()
  return toCategory(row!)
}

/** Updates a category. A category with transactions keeps its type. */
export async function updateCategory(
  db: Db,
  userId: string,
  id: string,
  input: CategoryInput,
): Promise<Category> {
  const current = await findOwned(db, userId, id)
  if (current.type !== input.type && (await usage(db, id)) > 0) {
    throw new ApiError(
      409,
      'type_locked',
      `This category has transactions, so it stays ${current.type}.`,
    )
  }
  await assertNameFree(db, userId, input, id)
  const [row] = await db
    .update(categories)
    .set(fields(input))
    .where(and(eq(categories.id, id), eq(categories.userId, userId)))
    .returning()
  return toCategory(row!)
}

/** Deletes a category nobody uses; otherwise explains how many transactions are in the way. */
export async function deleteCategory(db: Db, userId: string, id: string): Promise<void> {
  await findOwned(db, userId, id)
  const used = await usage(db, id)
  if (used > 0) {
    throw new ApiError(
      409,
      'category_in_use',
      `This category is used by ${used} ${used === 1 ? 'transaction' : 'transactions'}. ` +
        'Move or delete them first.',
      { count: used },
    )
  }
  await db.delete(categories).where(and(eq(categories.id, id), eq(categories.userId, userId)))
}

function fields(input: CategoryInput) {
  return {
    name: input.name,
    nameKey: input.name.toLowerCase(),
    type: input.type,
    color: input.color,
    // A limit only means something for expenses.
    budget: input.type === 'expense' ? input.budget : null,
  }
}

async function findOwned(db: Db, userId: string, id: string) {
  if (!isUuid(id)) throw notFound('category')
  const [row] = await db
    .select()
    .from(categories)
    .where(and(eq(categories.id, id), eq(categories.userId, userId)))
  if (!row) throw notFound('category')
  return row
}

async function usage(db: Db, categoryId: string): Promise<number> {
  const [row] = await db
    .select({ value: count() })
    .from(transactions)
    .where(eq(transactions.categoryId, categoryId))
  return row?.value ?? 0
}

async function assertNameFree(db: Db, userId: string, input: CategoryInput, exceptId?: string) {
  const conditions = [
    eq(categories.userId, userId),
    eq(categories.type, input.type),
    eq(categories.nameKey, input.name.toLowerCase()),
  ]
  if (exceptId) conditions.push(ne(categories.id, exceptId))
  const [taken] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(...conditions))
  if (taken) {
    throw new ApiError(
      409,
      'duplicate_name',
      `You already have an ${input.type} category with this name.`,
    )
  }
}
