import { describe, expect, it } from 'vitest'
import { editAmount, groupAmount } from './editAmount'

// The caret is written as `|`: '1,0|00' means the caret sits between the two zeros.
const split = (marked: string) => ({ caret: marked.indexOf('|'), text: marked.replace('|', '') })
const mark = ({ value, caret }: { value: string; caret: number }) =>
  `${value.slice(0, caret)}|${value.slice(caret)}`

/** Types (or pastes) `text` at the caret and returns what the field shows next. */
function type(marked: string, text: string) {
  const { caret, text: prev } = split(marked)
  const raw = prev.slice(0, caret) + text + prev.slice(caret)
  return mark(editAmount(prev, raw, caret + text.length))
}

/** Presses backspace at the caret. */
function backspace(marked: string) {
  const { caret, text: prev } = split(marked)
  return mark(editAmount(prev, prev.slice(0, caret - 1) + prev.slice(caret), caret - 1))
}

describe('groupAmount', () => {
  it.each([
    ['', ''],
    ['12', '12'],
    ['1234.5', '1,234.5'],
    ['1000000', '1,000,000'],
    ['1,234', '1,234'],
    ['12.', '12.'],
    ['0.5', '0.5'],
  ])('shows %j as %j', (value, shown) => {
    expect(groupAmount(value)).toBe(shown)
  })
})

describe('editAmount', () => {
  it('groups thousands as digits are typed', () => {
    expect(type('100|', '0')).toBe('1,000|')
    expect(type('9,999|', '9')).toBe('99,999|')
    expect(type('999,999|', '9')).toBe('9,999,999|')
  })

  it('keeps the caret where the digit went', () => {
    expect(type('1|,000', '5')).toBe('15|,000')
    expect(type('|1,000', '2')).toBe('2|1,000')
  })

  it('turns a typed comma or dot into the decimal point', () => {
    expect(type('1,000|', ',')).toBe('1,000.|')
    expect(type('12|', '.')).toBe('12.|')
    expect(type('|', ',')).toBe('0.|')
  })

  it('ignores a second decimal point, a third decimal and anything but digits', () => {
    expect(type('1.5|', '.')).toBe('1.5|')
    expect(type('1|.5', ',')).toBe('1|.5')
    expect(type('1.25|', '9')).toBe('1.25|')
    expect(type('12|', 'a')).toBe('12|')
  })

  it('drops leading zeros', () => {
    expect(type('0|', '5')).toBe('5|')
  })

  it('removes the digit before a thousands comma on backspace', () => {
    expect(backspace('12,|345')).toBe('1|,345')
    expect(backspace('1,000|')).toBe('100|')
  })

  it('reads pasted amounts in either style', () => {
    expect(type('|', '1 234,56')).toBe('1,234.56|')
    expect(type('|', '1,234.56')).toBe('1,234.56|')
    expect(type('|', '1,234')).toBe('1,234|')
  })

  it('replaces a selection', () => {
    expect(editAmount('1,000', '7', 1)).toEqual({ value: '7', caret: 1 })
  })
})
