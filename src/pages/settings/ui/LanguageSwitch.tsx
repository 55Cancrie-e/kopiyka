import { LANGUAGES, useT } from '@/shared/i18n'
import { useSettings } from '@/shared/preferences'
import { SegmentedControl } from '@/shared/ui/SegmentedControl'
import { messages } from './messages'

// Each language is named in itself, so someone who can't read the current one still finds theirs.
const LANGUAGE_NAMES = { en: 'English', uk: 'Українська' } as const

/** Picks the language of the app. Remembered in this browser, like the theme. */
export function LanguageSwitch() {
  const t = useT(messages)
  const language = useSettings((state) => state.language)
  const setLanguage = useSettings((state) => state.setLanguage)
  return (
    <SegmentedControl
      name="language"
      legend={t.language}
      hideLegend
      value={language}
      onChange={setLanguage}
      options={LANGUAGES.map((value) => ({ value, label: LANGUAGE_NAMES[value] }))}
    />
  )
}
