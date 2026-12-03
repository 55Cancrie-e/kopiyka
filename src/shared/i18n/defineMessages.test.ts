import { describe, expect, it } from 'vitest'
import { defineMessages } from './defineMessages'

describe('defineMessages', () => {
  it('returns both sets as given', () => {
    const messages = defineMessages({ en: { title: 'Budgets' }, uk: { title: 'Бюджети' } })
    expect(messages.uk.title).toBe('Бюджети')
  })

  it('makes the type check reject a Ukrainian set that does not match the English one', () => {
    // @ts-expect-error `uk` is missing `count`
    defineMessages({ en: { title: 'A', count: (n: number) => `${n}` }, uk: { title: 'А' } })
    // @ts-expect-error `uk` has a key English does not
    defineMessages({ en: { title: 'A' }, uk: { title: 'А', extra: 'Б' } })
  })
})
