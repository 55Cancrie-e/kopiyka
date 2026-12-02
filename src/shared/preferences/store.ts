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
  /** A member was signed in here, so a guest session next means they were signed out. */
  wasMember: boolean
  setCurrency: (currency: Currency) => void
  setTheme: (theme: ThemePreference) => void
  setWasMember: (wasMember: boolean) => void
}

/** localStorage key. index.html reads it too, to set the theme before the first paint. */
export const SETTINGS_STORAGE_KEY = 'kopiyka:v1:settings'

const isOneOf = <T extends string>(options: readonly T[], value: unknown): value is T =>
  typeof value === 'string' && (options as readonly string[]).includes(value)

/** The user's currency and theme, and whether a member was signed in, saved in localStorage. */
export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      currency: 'UAH',
      theme: 'system',
      wasMember: false,
      setCurrency: (currency) => set({ currency }),
      setTheme: (theme) => set({ theme }),
      setWasMember: (wasMember) => set({ wasMember }),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      partialize: ({ currency, theme, wasMember }) => ({ currency, theme, wasMember }),
      // Never trust what is in storage: an unknown currency would make Intl throw.
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<SettingsState>
        return {
          ...current,
          currency: isOneOf(CURRENCIES, saved.currency) ? saved.currency : current.currency,
          theme: isOneOf(THEMES, saved.theme) ? saved.theme : current.theme,
          wasMember: typeof saved.wasMember === 'boolean' ? saved.wasMember : current.wasMember,
        }
      },
    },
  ),
)

/** The chosen currency. Subscribes to that field only, so theme changes do not re-render money. */
export const useCurrency = () => useSettings((state) => state.currency)
