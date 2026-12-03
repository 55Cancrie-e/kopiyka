import { describe, expect, it } from 'vitest'
import { detectLanguage, intlLocale } from './language'

describe('detectLanguage', () => {
  it('picks Ukrainian when any preferred language is Ukrainian', () => {
    expect(detectLanguage(['uk-UA', 'en'])).toBe('uk')
    expect(detectLanguage(['en-GB', 'uk'])).toBe('uk')
  })

  it('falls back to English for everything else', () => {
    expect(detectLanguage(['ru-RU'])).toBe('en')
    expect(detectLanguage([])).toBe('en')
  })
})

describe('intlLocale', () => {
  it('maps each language to the locale Intl formats with', () => {
    expect(intlLocale('en')).toBe('en-US')
    expect(intlLocale('uk')).toBe('uk-UA')
  })
})
