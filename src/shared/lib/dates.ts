/** Dates are stored as local `YYYY-MM-DD` strings and months as `YYYY-MM`. */

const pad = (value: number) => String(value).padStart(2, '0')

export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function todayIso(): string {
  return toIsoDate(new Date())
}

export function toMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7)
}

export function currentMonth(): string {
  return toMonthKey(todayIso())
}

function parseMonth(month: string): [year: number, monthIndex: number] {
  const [year, monthNumber] = month.split('-').map(Number)
  return [year ?? 1970, (monthNumber ?? 1) - 1]
}

export function shiftMonth(month: string, delta: number): string {
  const [year, monthIndex] = parseMonth(month)
  const date = new Date(year, monthIndex + delta, 1)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`
}

export function daysInMonth(month: string): number {
  const [year, monthIndex] = parseMonth(month)
  return new Date(year, monthIndex + 1, 0).getDate()
}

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

export function isValidMonth(value: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year!, month! - 1, day!)
  return date.getFullYear() === year && date.getMonth() === month! - 1 && date.getDate() === day
}
