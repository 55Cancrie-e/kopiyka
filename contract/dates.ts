/**
 * Calendar helpers shared by the app and the API. Dates are local `YYYY-MM-DD` strings and
 * months are `YYYY-MM`, so no time zone ever sneaks into stored data.
 */

const pad = (value: number) => String(value).padStart(2, '0')

/** The local calendar date of `date` as `YYYY-MM-DD`. */
export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Today's local date as `YYYY-MM-DD`. */
export function todayIso(): string {
  return toIsoDate(new Date())
}

/** The `YYYY-MM` month a `YYYY-MM-DD` date falls in. */
export function toMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7)
}

/** This month as `YYYY-MM`. */
export function currentMonth(): string {
  return toMonthKey(todayIso())
}

/** Year and zero-based month index of a `YYYY-MM` string. */
export function parseMonth(month: string): [year: number, monthIndex: number] {
  const [year, monthNumber] = month.split('-').map(Number)
  return [year ?? 1970, (monthNumber ?? 1) - 1]
}

/** The month `delta` months before (negative) or after `month`. */
export function shiftMonth(month: string, delta: number): string {
  const [year, monthIndex] = parseMonth(month)
  const date = new Date(year, monthIndex + delta, 1)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`
}

/** How many days `month` has. */
export function daysInMonth(month: string): number {
  const [year, monthIndex] = parseMonth(month)
  return new Date(year, monthIndex + 1, 0).getDate()
}

/** A local `Date` at noon on `isoDate`, safe from daylight-saving edges. */
export function fromIsoDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number) as [number, number, number]
  return new Date(year, month - 1, day, 12)
}

/** True for a real calendar date written as `YYYY-MM-DD` (so `2026-02-30` is false). */
export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number) as [number, number, number]
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  )
}

/** True for a month written as `YYYY-MM` whose first day is a valid date. */
export function isValidMonth(value: string): boolean {
  return /^\d{4}-\d{2}$/.test(value) && isValidIsoDate(`${value}-01`)
}
