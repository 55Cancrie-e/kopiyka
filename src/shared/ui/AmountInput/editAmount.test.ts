import { describe, expect, it } from 'vitest'
import { amountFormat, editAmount, groupAmount } from './editAmount'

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

describe('editAmount in Ukrainian', () => {
  // Written with plain spaces for readability; the field uses a no-break space between groups.
  const NBSP = ' '
  const toField = (text: string) => text.replaceAll(' ', NBSP)
  const fromField = (text: string) => text.replaceAll(NBSP, ' ')
  const format = amountFormat('uk')

  function typeUk(marked: string, text: string) {
    const { caret, text: prev } = split(toField(marked))
    const raw = prev.slice(0, caret) + text + prev.slice(caret)
    return fromField(mark(editAmount(prev, raw, caret + text.length, format)))
  }

  function backspaceUk(marked: string) {
    const { caret, text: prev } = split(toField(marked))
    const raw = prev.slice(0, caret - 1) + prev.slice(caret)
    return fromField(mark(editAmount(prev, raw, caret - 1, format)))
  }

  it('groups with spaces and starts decimals with a comma', () => {
    let shown = '|'
    for (const key of ['1', '2', '3', '4', ',', '5']) shown = typeUk(shown, key)
    expect(shown).toBe('1 234,5|')
  })

  it('treats a typed dot as the decimal comma too', () => {
    expect(typeUk('12|', '.')).toBe('12,|')
    expect(typeUk('12,|', '5')).toBe('12,5|')
  })

  it('removes the digit before a group space on backspace', () => {
    expect(backspaceUk('1 |234')).toBe('|234')
  })

  it('reads pasted amounts in any style', () => {
    expect(typeUk('|', '1 234,56')).toBe('1 234,56|')
    expect(typeUk('|', '1234.56')).toBe('1 234,56|')
    expect(typeUk('|', '1,234.56')).toBe('1 234,56|')
  })

  it('reads a pasted amount with the currency after it', () => {
    expect(typeUk('|', '1 234,56 ₴')).toBe('1 234,56|')
    expect(typeUk('|', '12,5 грн')).toBe('12,5|')
  })

  it('shows a stored amount in the Ukrainian style', () => {
    expect(fromField(groupAmount('1234.56', format))).toBe('1 234,56')
    expect(fromField(groupAmount(toField('1 234,5'), format))).toBe('1 234,5')
  })
})
