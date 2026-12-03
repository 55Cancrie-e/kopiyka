import type { Language } from '@/shared/i18n'

/** What the amount field shows after an edit, and where its caret goes. */
export interface AmountEdit {
  value: string
  caret: number
}

/** How the field writes an amount: what separates thousands and what starts the decimals. */
export interface AmountFormat {
  group: string
  decimal: string
}

const FORMATS: Record<Language, AmountFormat> = {
  en: { group: ',', decimal: '.' },
  // A no-break space, as Intl uses, so `1 234` never wraps.
  uk: { group: '\u00a0', decimal: ',' },
}

/** The field's style in a language: `1,234.56` in English, `1 234,56` in Ukrainian. */
export const amountFormat = (language: Language): AmountFormat => FORMATS[language]

/** The field's text in the English style the editing works in, character for character. */
function toEnglish(text: string, format: AmountFormat): string {
  if (format === FORMATS.en) return text
  return text.replace(/[,\s\u202f]/g, (char) => (char === format.decimal ? '.' : ','))
}

/** English-style text back in the field's style, character for character. */
function fromEnglish(text: string, format: AmountFormat): string {
  if (format === FORMATS.en) return text
  return text.replace(/[,.]/g, (char) => (char === ',' ? format.group : format.decimal))
}

/** Adds thousands separators to an amount: `1234.5` becomes `1,234.5` (`1 234,5` in Ukrainian). */
export function groupAmount(value: string, format = FORMATS.en): string {
  const [whole = '', fraction] = toEnglish(value, format).replaceAll(',', '').split('.')
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return fromEnglish(fraction === undefined ? grouped : `${grouped}.${fraction}`, format)
}

/**
 * Applies one edit to the amount field. `previous` is what the field showed, `raw` what the
 * browser put there after the keystroke or paste, and `caret` where the browser left the caret.
 * The result keeps digits and one decimal point (a typed comma counts as one), at most two
 * decimals, and thousands commas; the caret stays after the same digit it followed. `format` is
 * the field's style; typed or pasted text is read in any style.
 */
export function editAmount(
  previous: string,
  raw: string,
  caret: number,
  format = FORMATS.en,
): AmountEdit {
  // Text after the caret is untouched, so whatever differs before it was typed or deleted.
  const after = toEnglish(raw.slice(caret), format)
  const limit = Math.min(caret, previous.length - after.length)
  let start = 0
  while (start < limit && previous[start] === raw[start]) start++

  let before = toEnglish(raw.slice(0, start), format)
  let inserted = raw.slice(start, caret)
  const removed = toEnglish(previous.slice(start, previous.length - after.length), format)

  // Backspace on a thousands separator would change nothing visible; delete the digit before it.
  if (inserted === '' && removed === ',') before = before.slice(0, -1)

  inserted = inserted === ',' ? '.' : fromPaste(inserted)
  if ((before + after).includes('.')) inserted = inserted.replaceAll('.', '')

  const kept = clean(before + inserted + after)
  const { value, shift } = trimWhole(kept)
  const digitsBeforeCaret = Math.max(0, clean(before + inserted).length + shift)
  const shown = groupAmount(value)
  return { value: fromEnglish(shown, format), caret: caretAfter(shown, digitsBeforeCaret) }
}

/** A pasted amount: with a dot, commas group thousands; without one, a final `,12` is decimal. */
function fromPaste(pasted: string): string {
  // Currency signs and spaces go first: `1 234,56 ₴` must still end in its decimals.
  const text = pasted.replace(/[^\d.,]/g, '')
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
