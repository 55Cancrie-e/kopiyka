import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { CURRENCIES, type Currency } from '@/shared/lib/money'

/** `system` follows the OS light or dark setting. */
export const THEMES = ['light', 'dark', 'system'] as const
/** The theme the user picked; `system` is resolved to light or dark when applied. */
export type ThemePreference = (typeof THEMES)[number]

interface SettingsState {
  currency: Currency
  theme: ThemePreference
  setCurrency: (currency: Currency) => void
  setTheme: (theme: ThemePreference) => void
}

/** localStorage key. index.html reads it too, to set the theme before the first paint. */
export const SETTINGS_STORAGE_KEY = 'kopiyka:v1:settings'

const isOneOf = <T extends string>(options: readonly T[], value: unknown): value is T =>
  typeof value === 'string' && (options as readonly string[]).includes(value)

/** The user's currency and theme, saved in localStorage. */
export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      currency: 'UAH',
      theme: 'system',
      setCurrency: (currency) => set({ currency }),
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      partialize: ({ currency, theme }) => ({ currency, theme }),
      // Never trust what is in storage: an unknown currency would make Intl throw.
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<SettingsState>
        return {
          ...current,
          currency: isOneOf(CURRENCIES, saved.currency) ? saved.currency : current.currency,
          theme: isOneOf(THEMES, saved.theme) ? saved.theme : current.theme,
        }
      },
    },
  ),
)

/** The chosen currency. Subscribes to that field only, so theme changes do not re-render money. */
export const useCurrency = () => useSettings((state) => state.currency)
