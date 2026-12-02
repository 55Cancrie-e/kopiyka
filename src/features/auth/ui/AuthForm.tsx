import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { signInSchema, signUpSchema } from '@contract/auth'
import type { SignInInput } from '@/shared/api'
import { describedBy } from '@/shared/lib/a11y'
import { Button } from '@/shared/ui/Button'
import { Field } from '@/shared/ui/Field'
import { Input } from '@/shared/ui/Input'
import { type AuthMode, useAuthenticate } from '../model/useAuth'

const COPY = {
  'sign-up': {
    schema: signUpSchema,
    passwordAutoComplete: 'new-password',
    hint: 'At least 8 characters',
    submit: 'Create account',
    pending: 'Creating account…',
  },
  'sign-in': {
    schema: signInSchema,
    passwordAutoComplete: 'current-password',
    hint: undefined,
    submit: 'Sign in',
    pending: 'Signing in…',
  },
} as const

/** Email and password, for creating an account or signing in. The server's answer shows below. */
export function AuthForm({ mode }: { mode: AuthMode }) {
  const copy = COPY[mode]
  const authenticate = useAuthenticate(mode)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignInInput>({
    resolver: zodResolver(copy.schema),
    defaultValues: { email: '', password: '' },
  })
  const emailId = `${mode}-email`
  const passwordId = `${mode}-password`

  return (
    <form
      onSubmit={handleSubmit((input) => authenticate.mutate(input))}
      noValidate
      className="flex flex-col gap-4"
    >
      <Field label="Email" htmlFor={emailId} error={errors.email?.message}>
        <Input
          id={emailId}
          type="email"
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={describedBy(emailId)}
          {...register('email')}
        />
      </Field>
      <Field
        label="Password"
        htmlFor={passwordId}
        hint={copy.hint}
        error={errors.password?.message}
      >
        <Input
          id={passwordId}
          type="password"
          autoComplete={copy.passwordAutoComplete}
          aria-invalid={Boolean(errors.password)}
          aria-describedby={describedBy(passwordId)}
          {...register('password')}
        />
      </Field>

      {authenticate.error && (
        <p role="alert" className="text-sm text-expense">
          {authenticate.error.message}
        </p>
      )}

      <Button type="submit" variant="primary" disabled={authenticate.isPending}>
        {authenticate.isPending ? copy.pending : copy.submit}
      </Button>
    </form>
  )
}
