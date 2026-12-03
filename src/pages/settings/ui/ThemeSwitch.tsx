import { useT } from '@/shared/i18n'
import { THEMES, useSettings } from '@/shared/preferences'
import { SegmentedControl } from '@/shared/ui/SegmentedControl'
import { messages } from './messages'

/** Light, dark, or whatever the operating system uses. */
export function ThemeSwitch() {
  const t = useT(messages)
  const theme = useSettings((state) => state.theme)
  const setTheme = useSettings((state) => state.setTheme)
  return (
    <SegmentedControl
      name="theme"
      legend={t.theme}
      hideLegend
      value={theme}
      onChange={setTheme}
      options={THEMES.map((value) => ({ value, label: t.themes[value] }))}
    />
  )
}
