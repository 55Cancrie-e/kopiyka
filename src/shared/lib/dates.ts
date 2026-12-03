import { parseMonth } from '@contract/dates'
import { getLanguage, intlLocale } from '@/shared/i18n/language'

/** Dates are stored as local `YYYY-MM-DD` strings and months as `YYYY-MM`. */
export {
  currentMonth,
  daysInMonth,
  isValidIsoDate,
  isValidMonth,
  shiftMonth,
  todayIso,
  toIsoDate,
  toMonthKey,
} from '@contract/dates'

const formatters = new Map<string, Intl.DateTimeFormat>()

/** A cached formatter for the current language. */
function formatter(kind: 'month' | 'shortMonth' | 'date'): Intl.DateTimeFormat {
  const locale = intlLocale(getLanguage())
  const key = `${locale}:${kind}`
  let found = formatters.get(key)
  if (!found) {
    found = new Intl.DateTimeFormat(
      locale,
      kind === 'month'
        ? { month: 'long', year: 'numeric' }
        : kind === 'shortMonth'
          ? { month: 'short' }
          : { month: 'short', day: 'numeric', year: 'numeric' },
    )
    formatters.set(key, found)
  }
  return found
}

export function formatMonth(month: string): string {
  const [year, monthIndex] = parseMonth(month)
  return formatter('month').format(new Date(year, monthIndex, 1))
}

export function formatShortMonth(month: string): string {
  const [year, monthIndex] = parseMonth(month)
  return formatter('shortMonth').format(new Date(year, monthIndex, 1))
}

export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  return formatter('date').format(new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1))
}
