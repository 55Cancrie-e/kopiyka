import { createId } from '@/shared/lib/id'
import { createRepository, readCollection } from './storage'
import type { Category, CategoryInput, Transaction } from './types'

const repository = createRepository<Category>('categories')

export class CategoryInUseError extends Error {
  readonly count: number

  constructor(count: number) {
    super(
      `This category is used by ${count} ${count === 1 ? 'transaction' : 'transactions'}. ` +
        'Move or delete them first.',
    )
    this.name = 'CategoryInUseError'
    this.count = count
  }
}

export const categoriesApi = {
  async list(): Promise<Category[]> {
    const items = await repository.list()
    return items.sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name))
  },

  create(input: CategoryInput): Promise<Category> {
    return repository.create({ ...input, id: createId() })
  },

  update(id: string, input: CategoryInput): Promise<Category> {
    return repository.update(id, input)
  },

  async remove(id: string): Promise<void> {
    const usage = readCollection<Transaction>('transactions').filter(
      (transaction) => transaction.categoryId === id,
    ).length
    if (usage > 0) throw new CategoryInUseError(usage)
    await repository.remove(id)
  },
}
