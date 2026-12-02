import { describe, expect, it } from 'vitest'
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
})
