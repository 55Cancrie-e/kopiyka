import { describe, expect, it } from 'vitest'
import { categories } from '@/test/fixtures'
import { createCategorySchema } from '@/features/categories/schema'
import { transactionFormSchema } from './schema'

const valid = {
  type: 'expense' as const,
  amount: '120,50',
  categoryId: 'food',
  date: '2026-11-30',
  note: '  Silpo  ',
}

describe('transactionFormSchema', () => {
  it('turns form values into a transaction input', () => {
    expect(transactionFormSchema.parse(valid)).toEqual({
      type: 'expense',
      amount: 120_50,
      categoryId: 'food',
      date: '2026-11-30',
      note: 'Silpo',
    })
  })

  it('explains what is wrong with each field', () => {
    const result = transactionFormSchema.safeParse({
      ...valid,
      amount: '-3',
      categoryId: '',
      date: '',
      note: 'x'.repeat(121),
    })
    expect(result.success).toBe(false)
    expect(result.error?.issues.map((issue) => [issue.path[0], issue.message])).toEqual([
      ['amount', 'Enter a positive amount, like 120.50.'],
      ['categoryId', 'Choose a category.'],
      ['date', 'Pick a date.'],
      ['note', 'Keep the note under 120 characters.'],
    ])
  })
})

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
