import { THEMES, useSettings } from '@/shared/preferences'
import { SegmentedControl } from '@/shared/ui/SegmentedControl'

const THEME_LABELS = { light: 'Light', dark: 'Dark', system: 'Match system' } as const

/** Light, dark, or whatever the operating system uses. */
export function ThemeSwitch() {
  const theme = useSettings((state) => state.theme)
  const setTheme = useSettings((state) => state.setTheme)
  return (
    <SegmentedControl
      name="theme"
      legend="Theme"
      hideLegend
      value={theme}
      onChange={setTheme}
      options={THEMES.map((value) => ({ value, label: THEME_LABELS[value] }))}
    />
  )
}
