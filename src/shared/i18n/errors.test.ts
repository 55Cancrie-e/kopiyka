import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ApiError } from '@contract/errors'
import { useSettings } from '@/shared/preferences'
import { useErrorText } from './errors'

const textOf = (error: unknown) => renderHook(() => useErrorText()).result.current(error)

describe('useErrorText', () => {
  it('shows the message as it came in English', () => {
    expect(
      textOf(new ApiError(409, 'email_taken', 'An account with this email already exists.')),
    ).toBe('An account with this email already exists.')
  })

  it('translates known codes in Ukrainian', () => {
    useSettings.getState().setLanguage('uk')
    expect(
      textOf(new ApiError(409, 'email_taken', 'An account with this email already exists.')),
    ).toBe('Акаунт із цією поштою вже існує.')
    expect(
      textOf(new ApiError(401, 'no_session', "Your session ended, so this wasn't saved.")),
    ).toBe('Сесія завершилась, тому це не збережено.')
  })

  it('puts the count into a Ukrainian category_in_use text', () => {
    useSettings.getState().setLanguage('uk')
    const error = new ApiError(409, 'category_in_use', 'Used.', { count: 3 })
    expect(textOf(error)).toContain('3 операції')
  })

  it('falls back to the message for a code it does not know', () => {
    useSettings.getState().setLanguage('uk')
    expect(textOf(new ApiError(418, 'teapot', "I'm a teapot."))).toBe("I'm a teapot.")
  })

  it('has a plain text for errors that are not from the API', () => {
    useSettings.getState().setLanguage('uk')
    expect(textOf(new TypeError('x is undefined'))).toBe('Щось пішло не так. Спробуй ще раз.')
  })
})

describe('useErrorText with a screen of its own', () => {
  it('uses the text the screen gives for a code', () => {
    useSettings.getState().setLanguage('uk')
    const text = renderHook(() => useErrorText()).result.current(
      new ApiError(401, 'invalid_credentials', 'The password is incorrect.'),
      { invalid_credentials: 'Неправильний пароль.' },
    )
    expect(text).toBe('Неправильний пароль.')
  })
})
