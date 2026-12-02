import { z } from 'zod'

/** Emails are compared trimmed and lowercased, so `Ann@Example.com ` finds `ann@example.com`. */
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, 'Use a shorter email.')
  .pipe(z.email('Enter a valid email.'))

/** A password being chosen. Never trimmed: spaces are part of it. */
export const newPasswordSchema = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .max(128, 'Use at most 128 characters.')

/** A password being checked. Any length a stored one could have; the check says if it's right. */
const passwordSchema = z
  .string()
  .min(1, 'Enter your password.')
  .max(128, 'Use at most 128 characters.')

export const signUpSchema = z.object({ email: emailSchema, password: newPasswordSchema })
export type SignUpInput = z.input<typeof signUpSchema>

export const signInSchema = z.object({ email: emailSchema, password: passwordSchema })
export type SignInInput = z.input<typeof signInSchema>

export const changePasswordSchema = z.object({ current: passwordSchema, next: newPasswordSchema })
export type ChangePasswordInput = z.input<typeof changePasswordSchema>

export const deleteAccountSchema = z.object({ password: passwordSchema })
export type DeleteAccountInput = z.input<typeof deleteAccountSchema>
