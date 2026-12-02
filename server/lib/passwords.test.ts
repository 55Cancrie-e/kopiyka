import { describe, expect, it } from 'vitest'
import { hashPassword, verifyPassword } from './passwords'

describe('passwords', () => {
  it('stores the parameters with the hash', async () => {
    expect(await hashPassword('correct horse')).toMatch(
      /^scrypt\$32768\$8\$1\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/,
    )
  })

  it('salts every hash', async () => {
    expect(await hashPassword('same one')).not.toBe(await hashPassword('same one'))
  })

  it('accepts the right password and refuses a wrong one', async () => {
    const stored = await hashPassword('correct horse')
    expect(await verifyPassword('correct horse', stored)).toBe(true)
    expect(await verifyPassword('correct horsE', stored)).toBe(false)
  })

  it('keeps spaces and non-Latin letters', async () => {
    const stored = await hashPassword('  пароль 1  ')
    expect(await verifyPassword('  пароль 1  ', stored)).toBe(true)
    expect(await verifyPassword('пароль 1', stored)).toBe(false)
  })

  it('treats NFKC-equivalent spellings as the same password', async () => {
    const stored = await hashPassword('Ｐａｓｓｗｏｒｄ１２')
    expect(await verifyPassword('Password12', stored)).toBe(true)
  })

  it('refuses a malformed stored hash', async () => {
    expect(await verifyPassword('anything', 'not-a-hash')).toBe(false)
    expect(await verifyPassword('anything', 'scrypt$0$8$1$AAAA$AAAA')).toBe(false)
  })
})
