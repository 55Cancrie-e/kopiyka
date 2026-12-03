import type { Language } from './language'

/**
 * A slice's texts in both languages. The Ukrainian set must have exactly the English keys and
 * types, so a missing or misspelled translation fails the type check instead of showing up blank.
 */
export function defineMessages<T>(messages: { en: T; uk: NoInfer<T> }): Record<Language, T> {
  return messages
}
