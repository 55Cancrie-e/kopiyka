import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  detectLanguage,
  LANGUAGES,
  setCurrentLanguage,
  type Language,
} from '@/shared/i18n/language'
import { CURRENCIES, type Currency } from '@/shared/lib/money'

/** `system` follows the OS light or dark setting. */
export const THEMES = ['light', 'dark', 'system'] as const
/** The theme the user picked; `system` is resolved to light or dark when applied. */
export type ThemePreference = (typeof THEMES)[number]

interface SettingsState {
  currency: Currency
  theme: ThemePreference
  language: Language
  /** A member was signed in here, so a guest session next means they were signed out. */
  wasMember: boolean
  setCurrency: (currency: Currency) => void
  setTheme: (theme: ThemePreference) => void
  setLanguage: (language: Language) => void
  setWasMember: (wasMember: boolean) => void
}

/** localStorage key. index.html reads it too, to set the theme before the first paint. */
export const SETTINGS_STORAGE_KEY = 'kopiyka:v1:settings'

const isOneOf = <T extends string>(options: readonly T[], value: unknown): value is T =>
  typeof value === 'string' && (options as readonly string[]).includes(value)

const browserLanguage = () =>
  detectLanguage(typeof navigator === 'undefined' ? [] : navigator.languages)

/** The user's currency, theme and language, and whether a member was signed in, saved in localStorage. */
export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      currency: 'UAH',
      theme: 'system',
      language: browserLanguage(),
      wasMember: false,
      setCurrency: (currency) => set({ currency }),
      setTheme: (theme) => set({ theme }),
      setLanguage: (language) => set({ language }),
      setWasMember: (wasMember) => set({ wasMember }),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      partialize: ({ currency, theme, language, wasMember }) => ({
        currency,
        theme,
        language,
        wasMember,
      }),
      // Never trust what is in storage: an unknown currency would make Intl throw.
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<SettingsState>
        const language = isOneOf(LANGUAGES, saved.language) ? saved.language : browserLanguage()
        return {
          ...current,
          currency: isOneOf(CURRENCIES, saved.currency) ? saved.currency : current.currency,
          theme: isOneOf(THEMES, saved.theme) ? saved.theme : current.theme,
          language,
          wasMember: typeof saved.wasMember === 'boolean' ? saved.wasMember : current.wasMember,
        }
      },
    },
  ),
)

// The Intl formatters read the language outside React. Keep their copy in step with the store,
// however it changes (including when storage is blocked and nothing is ever loaded).
setCurrentLanguage(useSettings.getState().language)
useSettings.subscribe((state) => setCurrentLanguage(state.language))

/** The chosen currency. Subscribes to that field only, so theme changes do not re-render money. */
export const useCurrency = () => useSettings((state) => state.currency)
