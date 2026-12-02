import { CurrencySwitch } from './CurrencySwitch'
import { ResetData } from './ResetData'
import { SettingsSection } from './SettingsSection'
import { ThemeSwitch } from './ThemeSwitch'

/** Currency, theme and data management. Preferences apply at once and are kept in this browser. */
export function SettingsPage() {
  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>

      <SettingsSection
        title="Currency"
        description="Changes how amounts are shown. Nothing is converted."
      >
        <CurrencySwitch />
      </SettingsSection>

      <SettingsSection title="Appearance">
        <ThemeSwitch />
      </SettingsSection>

      <SettingsSection
        title="Data"
        description="Your data is stored on the server and tied to this browser. Export a CSV from Transactions if you want a copy."
      >
        <ResetData />
      </SettingsSection>
    </div>
  )
}
