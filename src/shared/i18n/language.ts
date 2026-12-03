import type { Language } from '@contract/languages'

export { LANGUAGES, type Language } from '@contract/languages'

/** Ukrainian if the browser lists it among the preferred languages, otherwise English. */
export function detectLanguage(languages: readonly string[]): Language {
  return languages.some((tag) => tag.toLowerCase().startsWith('uk')) ? 'uk' : 'en'
}

/** The locale `Intl` formats dates, numbers and plurals with. */
export function intlLocale(language: Language): 'en-US' | 'uk-UA' {
  return language === 'uk' ? 'uk-UA' : 'en-US'
}

// The settings store owns the language; this copy lets plain formatting functions read it without
// importing the store, which itself imports from `shared/lib`.
let current: Language = 'en'

export const getLanguage = (): Language => current

export function setCurrentLanguage(language: Language): void {
  current = language
}
