import { parseMonth } from '@contract/dates'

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

const monthFormatter = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' })
const shortMonthFormatter = new Intl.DateTimeFormat('en-US', { month: 'short' })
const dateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

export function formatMonth(month: string): string {
  const [year, monthIndex] = parseMonth(month)
  return monthFormatter.format(new Date(year, monthIndex, 1))
}

export function formatShortMonth(month: string): string {
  const [year, monthIndex] = parseMonth(month)
  return shortMonthFormatter.format(new Date(year, monthIndex, 1))
}

export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  return dateFormatter.format(new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1))
}
