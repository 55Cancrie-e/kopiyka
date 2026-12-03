import { describe, expect, it } from 'vitest'
import { detectLanguage, getLanguage } from '@/shared/i18n/language'
import { SETTINGS_STORAGE_KEY, useSettings } from './store'

describe('preferences store', () => {
  it('persists under kopiyka:v1:settings so saved choices survive updates', () => {
    expect(SETTINGS_STORAGE_KEY).toBe('kopiyka:v1:settings')

    useSettings.getState().setCurrency('EUR')
    const saved = JSON.parse(localStorage.getItem('kopiyka:v1:settings') ?? '{}')
    expect(saved.state.currency).toBe('EUR')
  })

  it('remembers that a member was signed in', () => {
    useSettings.getState().setWasMember(true)

    const saved = JSON.parse(localStorage.getItem('kopiyka:v1:settings') ?? '{}')
    expect(saved.state.wasMember).toBe(true)
  })

  it('ignores a malformed wasMember in storage', async () => {
    useSettings.getState().setWasMember(false)
    localStorage.setItem(
      'kopiyka:v1:settings',
      JSON.stringify({ state: { wasMember: 'yes' }, version: 0 }),
    )

    await useSettings.persist.rehydrate()

    expect(useSettings.getState().wasMember).toBe(false)
  })

  it('keeps a saved language', async () => {
    localStorage.setItem(
      'kopiyka:v1:settings',
      JSON.stringify({ state: { language: 'uk' }, version: 0 }),
    )

    await useSettings.persist.rehydrate()

    expect(useSettings.getState().language).toBe('uk')
  })

  it.each([['ru'], [42], [undefined]])(
    'detects the language from the browser when the saved one is %s',
    async (language) => {
      useSettings.getState().setLanguage('uk')
      localStorage.setItem(
        'kopiyka:v1:settings',
        JSON.stringify({ state: { language }, version: 0 }),
      )

      await useSettings.persist.rehydrate()

      expect(useSettings.getState().language).toBe(detectLanguage(navigator.languages))
    },
  )

  it('tells the formatters about the language', () => {
    useSettings.getState().setLanguage('uk')
    expect(getLanguage()).toBe('uk')
  })

  it('tells the formatters about a language set any other way', () => {
    useSettings.setState({ language: 'uk' })
    expect(getLanguage()).toBe('uk')
  })
})
