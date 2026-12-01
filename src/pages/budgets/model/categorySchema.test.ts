import { describe, expect, it } from 'vitest'
import { categories } from '@/test/fixtures'
import { createCategorySchema } from './categorySchema'

describe('createCategorySchema', () => {
  const schema = createCategorySchema(categories)

  it('accepts an empty budget and drops budgets on income categories', () => {
    expect(schema.parse({ name: 'Pets', type: 'expense', color: '#2f7d5b', budget: '' })).toEqual({
      name: 'Pets',
      type: 'expense',
      color: '#2f7d5b',
      budget: null,
    })
    expect(
      schema.parse({ name: 'Bonus', type: 'income', color: '#2f7d5b', budget: '100' }).budget,
    ).toBeNull()
  })

  it('ignores a leftover invalid budget once the type is income', () => {
    const result = schema.safeParse({
      name: 'Bonus',
      type: 'income',
      color: '#2f7d5b',
      budget: 'abc',
    })
    expect(result.success).toBe(true)
    expect(result.data?.budget).toBeNull()
  })

  it('still checks the budget of an expense category', () => {
    const result = schema.safeParse({
      name: 'Pets',
      type: 'expense',
      color: '#2f7d5b',
      budget: 'abc',
    })
    expect(result.error?.issues.map((issue) => [issue.path[0], issue.message])).toEqual([
      ['budget', 'Enter a positive amount or leave it empty.'],
    ])
  })

  it('rejects duplicate names within the same type, ignoring case', () => {
    const result = schema.safeParse({
      name: 'groceries',
      type: 'expense',
      color: '#2f7d5b',
      budget: '',
    })
    expect(result.error?.issues[0]?.message).toBe(
      'You already have an expense category with this name.',
    )
  })

  it('lets a category keep its own name when edited', () => {
    const editing = createCategorySchema(categories, 'food')
    expect(
      editing.safeParse({ name: 'Groceries', type: 'expense', color: '#2f7d5b', budget: '500' })
        .success,
    ).toBe(true)
  })
})
