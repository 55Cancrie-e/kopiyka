import { describe, expect, it } from 'vitest'
import { categoryInputSchema, MAX_AMOUNT, transactionInputSchema } from './domain'

const input = {
  type: 'expense' as const,
  amount: 12_050,
  categoryId: '3f1c2a7e-8b4d-4c2a-9f1e-1a2b3c4d5e6f',
  date: '2026-11-30',
  note: 'Silpo',
}

describe('transactionInputSchema', () => {
  it('accepts the largest allowed amount and rejects one more', () => {
    expect(transactionInputSchema.safeParse({ ...input, amount: MAX_AMOUNT }).success).toBe(true)
    expect(transactionInputSchema.safeParse({ ...input, amount: MAX_AMOUNT + 1 }).success).toBe(
      false,
    )
  })

  it('rejects an impossible date like 2026-02-30', () => {
    expect(transactionInputSchema.safeParse({ ...input, date: '2026-02-30' }).success).toBe(false)
  })
})

describe('input schemas', () => {
  it('trims notes and names', () => {
    expect(transactionInputSchema.parse({ ...input, note: '  Silpo  ' }).note).toBe('Silpo')
    const category = categoryInputSchema.parse({
      name: '  Books ',
      type: 'expense',
      color: '#2f7d5b',
      budget: null,
    })
    expect(category.name).toBe('Books')
  })
})
