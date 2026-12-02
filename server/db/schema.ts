import { sql } from 'drizzle-orm'
import {
  bigint,
  check,
  date,
  foreignKey,
  index,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'

const kinds = ['guest', 'member'] as const
const types = ['income', 'expense'] as const

/**
 * A visitor. Everyone starts as a guest; signing up turns the guest into a member with an email
 * (trimmed and lowercased) and a password hash. Guests have neither, members both.
 */
export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    kind: text('kind', { enum: kinds }).notNull().default('guest'),
    email: text('email').unique(),
    /** `scrypt$N$r$p$salt$hash`, see server/lib/passwords.ts. */
    passwordHash: text('password_hash'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('users_kind_last_seen_idx').on(t.kind, t.lastSeenAt),
    check(
      'users_credentials_check',
      sql`(${t.kind} = 'member' and ${t.email} is not null and ${t.passwordHash} is not null)
        or (${t.kind} = 'guest' and ${t.email} is null and ${t.passwordHash} is null)`,
    ),
  ],
)

/** One failed password check for an email (known or not). Rows older than 15 minutes are pruned. */
export const signInAttempts = pgTable(
  'sign_in_attempts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    emailKey: text('email_key').notNull(),
    attemptedAt: timestamp('attempted_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('sign_in_attempts_email_idx').on(t.emailKey, t.attemptedAt)],
)

/** A signed-in browser. `id` is the SHA-256 of the cookie token, never the token itself. */
export const sessions = pgTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('sessions_user_idx').on(t.userId)],
)

/**
 * A user's category. `nameKey` is the name lowercased in JavaScript, so uniqueness ignores case
 * for any alphabet regardless of the database's locale.
 */
export const categories = pgTable(
  'categories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    nameKey: text('name_key').notNull(),
    type: text('type', { enum: types }).notNull(),
    color: text('color').notNull(),
    budget: bigint('budget', { mode: 'number' }),
  },
  (t) => [
    unique('categories_user_type_name_key').on(t.userId, t.type, t.nameKey),
    unique('categories_user_id_key').on(t.userId, t.id),
  ],
)

/**
 * A user's transaction. The category must belong to the same user (composite foreign key), and
 * `noteKey` is the lowercased note for case-insensitive search in any alphabet.
 */
export const transactions = pgTable(
  'transactions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: text('type', { enum: types }).notNull(),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    categoryId: uuid('category_id').notNull(),
    date: date('date', { mode: 'string' }).notNull(),
    note: text('note').notNull().default(''),
    noteKey: text('note_key').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    /** Insertion order. Breaks ties between rows created in the same instant (e.g. one import). */
    seq: bigint('seq', { mode: 'number' }).generatedAlwaysAsIdentity(),
  },
  (t) => [
    foreignKey({
      name: 'transactions_category_fk',
      columns: [t.userId, t.categoryId],
      foreignColumns: [categories.userId, categories.id],
    }),
    index('transactions_user_date_idx').on(t.userId, t.date.desc(), t.createdAt.desc()),
    index('transactions_category_idx').on(t.categoryId),
  ],
)
