import { useSettings } from '@/shared/preferences'
import type { Language } from './language'

/** The language the app is shown in. */
export const useLanguage = (): Language => useSettings((state) => state.language)

/** The texts of `messages` in the current language: `t.title`, `t.count(3)`. */
export function useT<T>(messages: Record<Language, T>): T {
  return messages[useLanguage()]
}
