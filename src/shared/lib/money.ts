import { getLanguage, intlLocale } from '@/shared/i18n/language'

export const CURRENCIES = ['UAH', 'USD', 'EUR'] as const
export type Currency = (typeof CURRENCIES)[number]

/** Upper bound for a single amount: 999 999 999.99 in major units. */
const MAX_MINOR = 99_999_999_999

const formatterCache = new Map<string, Intl.NumberFormat>()

function getFormatter(currency: Currency, options: Intl.NumberFormatOptions) {
  const locale = intlLocale(getLanguage())
  const key = `${locale}:${currency}:${JSON.stringify(options)}`
  let formatter = formatterCache.get(key)
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
      ...options,
    })
    formatterCache.set(key, formatter)
  }
  return formatter
}

/** Formats an amount stored in minor units (kopiyky, cents) for display. */
export function formatMoney(
  minor: number,
  currency: Currency,
  options: { signDisplay?: 'auto' | 'always' } = {},
): string {
  return getFormatter(currency, { signDisplay: options.signDisplay ?? 'auto' }).format(minor / 100)
}

/** Short form for chart axes and tight spaces: ₴12.5K, or 12,5 тис. ₴ in Ukrainian. */
export function formatCompactMoney(minor: number, currency: Currency): string {
  return getFormatter(currency, {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(minor / 100)
}

// "1,234.56": commas group thousands, a dot starts the decimals.
const GROUPED = /^(\d{1,3}(?:,\d{3})+)(?:\.(\d{0,2}))?$/
// "1234.56" or "1234,56": a comma with one or two digits after it is a decimal comma.
const PLAIN = /^(\d+)(?:[.,](\d{0,2}))?$/

/**
 * Parses user input like "12", "12.5", "12,50", "1,234.56" or "1 234.56" into minor units.
 * Returns null for anything that is not a positive amount with at most two decimals.
 */
export function parseAmount(input: string): number | null {
  const normalized = input.replace(/[\s  ]/g, '')
  const match = GROUPED.exec(normalized) ?? PLAIN.exec(normalized)
  if (!match) return null

  const whole = Number(match[1]!.replaceAll(',', ''))
  const fraction = Number((match[2] ?? '').padEnd(2, '0'))
  const minor = whole * 100 + fraction

  if (minor <= 0 || minor > MAX_MINOR) return null
  return minor
}

/** Converts minor units into a plain string suitable for an input field or CSV. */
export function toAmountInput(minor: number): string {
  return (minor / 100).toFixed(2)
}
