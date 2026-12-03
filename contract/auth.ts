import { z } from 'zod'

/** What the auth schemas say about a wrong value. The client passes them in the user's language. */
export interface AuthTexts {
  emailTooLong: string
  emailInvalid: string
  passwordTooShort: string
  passwordTooLong: string
  passwordMissing: string
}

export const AUTH_TEXTS_EN: AuthTexts = {
  emailTooLong: 'Use a shorter email.',
  emailInvalid: 'Enter a valid email.',
  passwordTooShort: 'Use at least 8 characters.',
  passwordTooLong: 'Use at most 128 characters.',
  passwordMissing: 'Enter your password.',
}

/** The auth schemas, with their messages in the given texts. */
export function makeAuthSchemas(text: AuthTexts) {
  /** Emails are compared trimmed and lowercased, so `Ann@Example.com ` finds `ann@example.com`. */
  const email = z
    .string()
    .trim()
    .toLowerCase()
    .max(254, text.emailTooLong)
    .pipe(z.email(text.emailInvalid))
  /** A password being chosen. Never trimmed: spaces are part of it. */
  const newPassword = z.string().min(8, text.passwordTooShort).max(128, text.passwordTooLong)
  /** A password being checked. Any length a stored one could have; the check says if it's right. */
  const password = z.string().min(1, text.passwordMissing).max(128, text.passwordTooLong)
  return {
    email,
    newPassword,
    signUp: z.object({ email, password: newPassword }),
    signIn: z.object({ email, password }),
    changePassword: z.object({ current: password, next: newPassword }),
    deleteAccount: z.object({ password }),
  }
}

const english = makeAuthSchemas(AUTH_TEXTS_EN)

export const emailSchema = english.email
export const newPasswordSchema = english.newPassword

export const signUpSchema = english.signUp
export type SignUpInput = z.input<typeof signUpSchema>

export const signInSchema = english.signIn
export type SignInInput = z.input<typeof signInSchema>

export const changePasswordSchema = english.changePassword
export type ChangePasswordInput = z.input<typeof changePasswordSchema>

export const deleteAccountSchema = english.deleteAccount
export type DeleteAccountInput = z.input<typeof deleteAccountSchema>
