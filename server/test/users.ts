import type { Db } from '../db/client'
import { users } from '../db/schema'
import { seedWorkspace } from '../db/seed'

/** A user with the default categories, and the demo transactions when asked. */
export async function createUser(
  db: Db,
  { withDemo = false, today = new Date(2026, 10, 20, 12) } = {},
): Promise<string> {
  const [user] = await db.insert(users).values({}).returning()
  await seedWorkspace(db, user!.id, { today, withDemo })
  return user!.id
}
