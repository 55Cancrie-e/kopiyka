import { ApiError } from '@/shared/api/errors'
import type { Category, CategoryInput, Transaction } from '@/shared/api/types'
import { createId } from '@/shared/lib/id'
import { createRepository, readCollection } from './storage'

const repository = createRepository<Category>('categories')

/** A category with transactions cannot be deleted; the message says how many are in the way. */
function categoryInUse(count: number): ApiError {
  return new ApiError(
    409,
    'category_in_use',
    `This category is used by ${count} ${count === 1 ? 'transaction' : 'transactions'}. ` +
      'Move or delete them first.',
    { count },
  )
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
    if (usage > 0) throw categoryInUse(usage)
    await repository.remove(id)
  },
}
