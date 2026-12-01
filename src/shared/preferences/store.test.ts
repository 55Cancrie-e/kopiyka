import { describe, expect, it } from 'vitest'
import { SETTINGS_STORAGE_KEY, useSettings } from './store'

describe('preferences store', () => {
  it('persists under kopiyka:v1:settings so saved choices survive updates', () => {
    expect(SETTINGS_STORAGE_KEY).toBe('kopiyka:v1:settings')

    useSettings.getState().setCurrency('EUR')
    const saved = JSON.parse(localStorage.getItem('kopiyka:v1:settings') ?? '{}')
    expect(saved.state.currency).toBe('EUR')
  })
})
