/** Every transaction and category is one or the other. */
export type TransactionType = 'income' | 'expense'

/** A spending or income category, as the backend stores it. */
export interface Category {
  id: string
  name: string
  type: TransactionType
  /** Hex colour used in charts and badges. */
  color: string
  /** Monthly spending limit in minor units. Only meaningful for expense categories. */
  budget: number | null
}

/** What the app sends to create or update a category; the backend assigns `id`. */
export type CategoryInput = Omit<Category, 'id'>

/** One income or expense entry, as the backend stores it. */
export interface Transaction {
  id: string
  type: TransactionType
  /** Always positive, in minor units. The sign comes from `type`. */
  amount: number
  categoryId: string
  /** Local date, `YYYY-MM-DD`. */
  date: string
  note: string
  createdAt: string
}

/** What the app sends to create or update a transaction; the backend adds `id` and `createdAt`. */
export type TransactionInput = Omit<Transaction, 'id' | 'createdAt'>
