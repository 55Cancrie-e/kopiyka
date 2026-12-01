import { describe, expect, it } from 'vitest'
import { ApiError } from '@/shared/api/errors'
import { categoriesApi } from './categories'
import { transactionsApi } from './transactions'

describe('categoriesApi.remove', () => {
  it('refuses to delete a category that still has transactions', async () => {
    const category = await categoriesApi.create({
      name: 'Books',
      type: 'expense',
      color: '#000000',
      budget: null,
    })
    await transactionsApi.create({
      type: 'expense',
      amount: 25_000,
      categoryId: category.id,
      date: '2026-11-02',
      note: '',
    })

    const error = await categoriesApi.remove(category.id).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 409, code: 'category_in_use', details: { count: 1 } })
    expect((error as ApiError).message).toMatch(/used by 1 transaction\./)
    expect(await categoriesApi.list()).toHaveLength(1)
  })

  it('deletes an unused category', async () => {
    const category = await categoriesApi.create({
      name: 'Books',
      type: 'expense',
      color: '#000000',
      budget: null,
    })
    await categoriesApi.remove(category.id)
    expect(await categoriesApi.list()).toEqual([])
  })
})
