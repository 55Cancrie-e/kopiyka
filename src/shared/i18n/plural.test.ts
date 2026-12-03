import { describe, expect, it } from 'vitest'
import { plural } from './plural'

describe('plural', () => {
  it('uses the three Ukrainian forms', () => {
    const forms = { one: 'операція', few: 'операції', many: 'операцій', other: 'операції' }
    expect([1, 3, 5, 11, 21, 22, 25].map((n) => plural('uk', n, forms))).toEqual([
      'операція',
      'операції',
      'операцій',
      'операцій',
      'операція',
      'операції',
      'операцій',
    ])
  })

  it('uses one and other in English', () => {
    expect(plural('en', 1, { one: 'row', other: 'rows' })).toBe('row')
    expect(plural('en', 2, { one: 'row', other: 'rows' })).toBe('rows')
  })
})
