import { AUTH_TEXTS_EN } from '@contract/auth'
import { defineMessages } from '@/shared/i18n'

export const messages = defineMessages({
  en: {
    signedOutTitle: "You've been signed out",
    signedOutText: 'Sign in to see your data.',
    notNow: 'Not now',
    signIn: 'Sign in',
    signOut: 'Sign out',
    email: 'Email',
    password: 'Password',
    passwordHint: 'At least 8 characters',
    forms: {
      'sign-up': { submit: 'Create account', pending: 'Creating account…' },
      'sign-in': { submit: 'Sign in', pending: 'Signing in…' },
    },
    validation: AUTH_TEXTS_EN,
  },
  uk: {
    signedOutTitle: 'Сеанс в акаунті завершено',
    signedOutText: 'Увійди, щоб побачити свої дані.',
    notNow: 'Не зараз',
    signIn: 'Увійти',
    signOut: 'Вийти',
    email: 'Пошта',
    password: 'Пароль',
    passwordHint: 'Щонайменше 8 символів',
    forms: {
      'sign-up': { submit: 'Створити акаунт', pending: 'Створюємо акаунт…' },
      'sign-in': { submit: 'Увійти', pending: 'Входимо…' },
    },
    validation: {
      emailTooLong: 'Пошта задовга.',
      emailInvalid: 'Введи правильну пошту.',
      passwordTooShort: 'Пароль має бути щонайменше 8 символів.',
      passwordTooLong: 'Пароль має бути не довше 128 символів.',
      passwordMissing: 'Введи пароль.',
    },
  },
})
