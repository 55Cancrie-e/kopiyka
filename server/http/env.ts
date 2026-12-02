import type { Db } from '../db/client'

/** What every request carries: the database, and for signed-in routes the user's id. */
export type AppEnv = { Variables: { db: Db; userId: string } }
