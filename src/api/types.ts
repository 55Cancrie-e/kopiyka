export type TransactionType = 'income' | 'expense'

export interface Category {
  id: string
  name: string
  type: TransactionType
  /** Hex colour used in charts and badges. */
  color: string
  /** Monthly spending limit in minor units. Only meaningful for expense categories. */
  budget: number | null
}

export type CategoryInput = Omit<Category, 'id'>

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

export type TransactionInput = Omit<Transaction, 'id' | 'createdAt'>
