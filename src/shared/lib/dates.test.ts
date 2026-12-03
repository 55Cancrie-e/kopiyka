import { afterEach, describe, expect, it } from 'vitest'
import { setCurrentLanguage } from '@/shared/i18n/language'
import {
  daysInMonth,
  formatDate,
  formatMonth,
  formatShortMonth,
  isValidIsoDate,
  isValidMonth,
  shiftMonth,
  toIsoDate,
  toMonthKey,
} from './dates'

describe('dates', () => {
  it('formats a local date as YYYY-MM-DD', () => {
    expect(toIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05')
  })

  it('extracts the month key', () => {
    expect(toMonthKey('2026-11-03')).toBe('2026-11')
  })

  it('shifts months across year boundaries', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2026-01', -1)).toBe('2025-12')
    expect(shiftMonth('2026-05', -6)).toBe('2025-11')
  })

  it('knows how many days a month has', () => {
    expect(daysInMonth('2026-02')).toBe(28)
    expect(daysInMonth('2028-02')).toBe(29)
    expect(daysInMonth('2026-11')).toBe(30)
  })

  it('formats a month for humans', () => {
    expect(formatMonth('2026-11')).toBe('November 2026')
  })

  it('validates ISO dates, including impossible days', () => {
    expect(isValidIsoDate('2026-11-30')).toBe(true)
    expect(isValidIsoDate('2026-02-30')).toBe(false)
    expect(isValidIsoDate('2026-13-01')).toBe(false)
    expect(isValidIsoDate('30.11.2026')).toBe(false)
    expect(isValidIsoDate('')).toBe(false)
  })

  it('validates month keys', () => {
    expect(isValidMonth('2026-11')).toBe(true)
    expect(isValidMonth('2026-00')).toBe(false)
    expect(isValidMonth('2026-1')).toBe(false)
    // Like isValidIsoDate: Date reads years 0-99 as 1900-1999, and Postgres has no year 0.
    expect(isValidMonth('0000-01')).toBe(false)
    expect(isValidMonth('0099-12')).toBe(false)
  })
})

describe('dates in Ukrainian', () => {
  afterEach(() => setCurrentLanguage('en'))

  it('formats days and months the Ukrainian way', () => {
    setCurrentLanguage('uk')
    expect(formatDate('2026-12-03')).toBe('3 груд. 2026 р.')
    expect(formatMonth('2026-12')).toBe('грудень 2026 р.')
    expect(formatShortMonth('2026-12')).toBe('груд.')
  })
})
