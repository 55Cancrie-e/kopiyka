import { afterEach, describe, expect, it } from 'vitest'
import { setCurrentLanguage } from '@/shared/i18n/language'
import { formatCompactMoney, formatMoney, parseAmount, toAmountInput } from './money'

describe('formatMoney', () => {
  it('formats minor units with the currency symbol', () => {
    expect(formatMoney(123456, 'UAH')).toBe('₴1,234.56')
    expect(formatMoney(5, 'USD')).toBe('$0.05')
    expect(formatMoney(100000, 'EUR')).toBe('€1,000.00')
  })

  it('can always show the sign', () => {
    expect(formatMoney(2500, 'UAH', { signDisplay: 'always' })).toBe('+₴25.00')
    expect(formatMoney(-2500, 'UAH', { signDisplay: 'always' })).toBe('-₴25.00')
  })
})

describe('formatCompactMoney', () => {
  it('shortens large values for chart axes', () => {
    expect(formatCompactMoney(1_250_000, 'UAH')).toBe('₴12.5K')
    expect(formatCompactMoney(90_00, 'USD')).toBe('$90')
  })
})

describe('parseAmount', () => {
  it.each([
    ['12', 1200],
    ['12.5', 1250],
    ['12,5', 1250],
    ['0.01', 1],
    ['1 234.56', 123456],
    [' 99.90 ', 9990],
    ['1,000', 100000],
    ['1,234.56', 123456],
    ['1,000,000.5', 100000050],
    ['12,50', 1250],
    ['12.', 1200],
  ])('parses %j as %i minor units', (input, expected) => {
    expect(parseAmount(input)).toBe(expected)
  })

  it.each(['', 'abc', '-5', '0', '0.00', '1.234', '1,23,456', '1,000,00', '1,0000', '.5', '1e3'])(
    'rejects %j',
    (input) => {
      expect(parseAmount(input)).toBeNull()
    },
  )

  it('rejects absurdly large amounts', () => {
    expect(parseAmount('10000000000')).toBeNull()
  })
})

describe('toAmountInput', () => {
  it('turns minor units back into an editable string', () => {
    expect(toAmountInput(123456)).toBe('1234.56')
    expect(toAmountInput(5)).toBe('0.05')
  })
})

describe('money in Ukrainian', () => {
  afterEach(() => setCurrentLanguage('en'))
  // Intl separates groups with a no-break space; compare with plain spaces.
  const plain = (text: string) => text.replace(/[  ]/g, ' ')

  it('formats with Ukrainian grouping, decimal comma and the symbol last', () => {
    setCurrentLanguage('uk')
    expect(plain(formatMoney(123456, 'UAH'))).toBe('1 234,56 ₴')
    expect(plain(formatCompactMoney(1_250_000, 'UAH'))).toBe('12,5 тис. ₴')
  })

  it('switches back to English', () => {
    setCurrentLanguage('uk')
    formatMoney(123456, 'UAH')
    setCurrentLanguage('en')
    expect(formatMoney(123456, 'UAH')).toBe('₴1,234.56')
  })
})
