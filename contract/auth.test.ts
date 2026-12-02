import { describe, expect, it } from 'vitest'
import { signInSchema, signUpSchema } from './auth'

describe('auth schemas', () => {
  it('normalizes the email', () => {
    expect(signInSchema.parse({ email: ' Ann@Example.COM ', password: 'x' }).email).toBe(
      'ann@example.com',
    )
  })

  it('keeps the password exactly as typed', () => {
    expect(signUpSchema.parse({ email: 'a@b.co', password: '  пароль 1  ' }).password).toBe(
      '  пароль 1  ',
    )
  })

  it('asks for at least 8 characters on sign-up', () => {
    const result = signUpSchema.safeParse({ email: 'a@b.co', password: 'short' })
    expect(result.error?.issues[0]?.message).toBe('Use at least 8 characters.')
  })

  it('refuses passwords over 128 characters', () => {
    expect(signUpSchema.safeParse({ email: 'a@b.co', password: 'x'.repeat(129) }).success).toBe(
      false,
    )
  })

  it('refuses a malformed email', () => {
    expect(signUpSchema.safeParse({ email: 'ann@', password: 'long enough' }).success).toBe(false)
  })
})
