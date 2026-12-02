import type { Db } from '../db/client'
import { users } from '../db/schema'
import { seedWorkspace } from '../db/seed'
import { signUp } from '../services/accounts'
import { createSession } from '../services/sessions'

/** A user with the default categories, and the demo transactions when asked. */
export async function createUser(
  db: Db,
  { withDemo = false, today = new Date(2026, 10, 20, 12) } = {},
): Promise<string> {
  const [user] = await db.insert(users).values({}).returning()
  await seedWorkspace(db, user!.id, { today, withDemo })
  return user!.id
}

/** A member with a session, as if a guest had signed up. Returns the user's id and cookie token. */
export async function createMember(
  db: Db,
  { email = 'ann@example.com', password = 'correct horse', withDemo = false } = {},
): Promise<{ userId: string; token: string }> {
  const userId = await createUser(db, { withDemo })
  const guest = await createSession(db, userId, new Date())
  const member = await signUp(db, { token: guest.token, email, password })
  return { userId, token: member.token }
}
