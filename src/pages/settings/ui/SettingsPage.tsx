import { useT } from '@/shared/i18n'
import { AccountSection } from './AccountSection'
import { CurrencySwitch } from './CurrencySwitch'
import { LanguageSwitch } from './LanguageSwitch'
import { messages } from './messages'
import { ResetData } from './ResetData'
import { SettingsSection } from './SettingsSection'
import { ThemeSwitch } from './ThemeSwitch'

/**
 * Account, language, currency, theme and data management. Preferences apply at once and are kept in this
 * browser.
 */
export function SettingsPage() {
  const t = useT(messages)
  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <h1 className="text-3xl font-semibold tracking-tight">{t.title}</h1>

      <AccountSection />

      <SettingsSection title={t.language}>
        <LanguageSwitch />
      </SettingsSection>

      <SettingsSection title={t.currency} description={t.currencyText}>
        <CurrencySwitch />
      </SettingsSection>

      <SettingsSection title={t.appearance}>
        <ThemeSwitch />
      </SettingsSection>

      <SettingsSection title={t.data} description={t.dataText}>
        <ResetData />
      </SettingsSection>
    </div>
  )
}
