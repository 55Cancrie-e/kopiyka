/** What the amount field shows after an edit, and where its caret goes. */
export interface AmountEdit {
  value: string
  caret: number
}

/** Adds thousands commas to a plain amount: `1234.5` becomes `1,234.5`. */
export function groupAmount(value: string): string {
  const [whole = '', fraction] = value.replaceAll(',', '').split('.')
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return fraction === undefined ? grouped : `${grouped}.${fraction}`
}

/**
 * Applies one edit to the amount field. `previous` is what the field showed, `raw` what the
 * browser put there after the keystroke or paste, and `caret` where the browser left the caret.
 * The result keeps digits and one decimal point (a typed comma counts as one), at most two
 * decimals, and thousands commas; the caret stays after the same digit it followed.
 */
export function editAmount(previous: string, raw: string, caret: number): AmountEdit {
  // Text after the caret is untouched, so whatever differs before it was typed or deleted.
  const after = raw.slice(caret)
  const limit = Math.min(caret, previous.length - after.length)
  let start = 0
  while (start < limit && previous[start] === raw[start]) start++

  let before = raw.slice(0, start)
  let inserted = raw.slice(start, caret)
  const removed = previous.slice(start, previous.length - after.length)

  // Backspace on a thousands comma would change nothing visible; delete the digit before it.
  if (inserted === '' && removed === ',') before = before.slice(0, -1)

  inserted = inserted === ',' ? '.' : fromPaste(inserted)
  if ((before + after).includes('.')) inserted = inserted.replaceAll('.', '')

  const kept = clean(before + inserted + after)
  const { value, shift } = trimWhole(kept)
  const digitsBeforeCaret = Math.max(0, clean(before + inserted).length + shift)
  const shown = groupAmount(value)
  return { value: shown, caret: caretAfter(shown, digitsBeforeCaret) }
}

/** A pasted amount: with a dot, commas group thousands; without one, a final `,12` is decimal. */
function fromPaste(text: string): string {
  if (text.includes('.')) return text.replaceAll(',', '')
  return text.replace(/,(?=\d{1,2}$)/, '.').replaceAll(',', '')
}

/** Keeps digits and the first decimal point, with at most two digits after it. */
function clean(text: string): string {
  let out = ''
  let point = -1
  for (const char of text) {
    if (char === '.' && point === -1) {
      point = out.length
      out += char
    } else if (char >= '0' && char <= '9' && (point === -1 || out.length - point <= 2)) {
      out += char
    }
  }
  return out
}

/**
 * Drops leading zeros (`007` → `7`) and puts a zero before a bare point (`.5` → `0.5`).
 * `shift` is how many characters that added (positive) or removed (negative) at the start.
 */
function trimWhole(value: string): { value: string; shift: number } {
  const zeros = /^0+(?=\d)/.exec(value)?.[0].length ?? 0
  const trimmed = value.slice(zeros)
  return trimmed.startsWith('.')
    ? { value: `0${trimmed}`, shift: 1 - zeros }
    : { value: trimmed, shift: -zeros }
}

/** The position right after the `count`-th digit or point in `shown`, skipping commas. */
function caretAfter(shown: string, count: number): number {
  if (count === 0) return 0
  let seen = 0
  for (let i = 0; i < shown.length; i++) {
    if (shown[i] !== ',' && ++seen === count) return i + 1
  }
  return shown.length
}
