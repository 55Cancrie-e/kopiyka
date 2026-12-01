import { describe, expect, it } from 'vitest'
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
