import { intlLocale, type Language } from './language'

const rules = new Map<Language, Intl.PluralRules>()

/** Picks the word form for `count`: Ukrainian has one, few and many; English one and other. */
export function plural(
  language: Language,
  count: number,
  forms: { one: string; few?: string; many?: string; other: string },
): string {
  let rule = rules.get(language)
  if (!rule) {
    rule = new Intl.PluralRules(intlLocale(language))
    rules.set(language, rule)
  }
  const category = rule.select(count)
  return (
    (category === 'one' || category === 'few' || category === 'many'
      ? forms[category]
      : undefined) ?? forms.other
  )
}
