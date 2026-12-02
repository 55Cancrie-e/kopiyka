import type { Category, Transaction } from '@contract/domain'

export const categories: Category[] = [
  { id: 'salary', name: 'Salary', type: 'income', color: '#2f7d5b', budget: null },
  { id: 'food', name: 'Groceries', type: 'expense', color: '#d08a2c', budget: 500_00 },
  { id: 'cafes', name: 'Cafés', type: 'expense', color: '#c4573f', budget: 200_00 },
  { id: 'travel', name: 'Travel', type: 'expense', color: '#2f8fc0', budget: null },
]

export const categoriesById = new Map(categories.map((c) => [c.id, c]))

let counter = 0

export function makeTransaction(overrides: Partial<Transaction> = {}): Transaction {
  counter += 1
  return {
    id: `t${counter}`,
    type: 'expense',
    amount: 100_00,
    categoryId: 'food',
    date: '2026-11-10',
    note: '',
    createdAt: `2026-11-10T10:00:${String(counter % 60).padStart(2, '0')}.000Z`,
    ...overrides,
  }
}
