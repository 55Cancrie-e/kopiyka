import { createId } from '@/shared/lib/id'
import { createRepository } from './storage'
import type { Transaction, TransactionInput } from '@/shared/api/types'

const repository = createRepository<Transaction>('transactions')

const newestFirst = (a: Transaction, b: Transaction) =>
  b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)

function build(input: TransactionInput): Transaction {
  return { ...input, id: createId(), createdAt: new Date().toISOString() }
}

export const transactionsApi = {
  async list(): Promise<Transaction[]> {
    const items = await repository.list()
    return items.sort(newestFirst)
  },

  create(input: TransactionInput): Promise<Transaction> {
    return repository.create(build(input))
  },

  update(id: string, input: TransactionInput): Promise<Transaction> {
    return repository.update(id, input)
  },

  remove(id: string): Promise<void> {
    return repository.remove(id)
  },

  importMany(inputs: TransactionInput[]): Promise<Transaction[]> {
    return repository.createMany(inputs.map(build))
  },
}
