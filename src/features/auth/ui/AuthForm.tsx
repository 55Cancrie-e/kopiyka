import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { SignInInput } from '@/shared/api'
import { useErrorText, useT } from '@/shared/i18n'
import { describedBy } from '@/shared/lib/a11y'
import { Button } from '@/shared/ui/Button'
import { Field } from '@/shared/ui/Field'
import { Input } from '@/shared/ui/Input'
import { messages } from '../model/messages'
import { type AuthMode, useAuthenticate } from '../model/useAuth'
import { useAuthSchemas } from '../model/useAuthSchemas'

/** Email and password, for creating an account or signing in. The server's answer shows below. */
export function AuthForm({ mode }: { mode: AuthMode }) {
  const t = useT(messages)
  const errorText = useErrorText()
  const schemas = useAuthSchemas()
  const signingUp = mode === 'sign-up'
  const authenticate = useAuthenticate(mode)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignInInput>({
    resolver: zodResolver(signingUp ? schemas.signUp : schemas.signIn),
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
      <Field label={t.email} htmlFor={emailId} error={errors.email?.message}>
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
        label={t.password}
        htmlFor={passwordId}
        hint={signingUp ? t.passwordHint : undefined}
        error={errors.password?.message}
      >
        <Input
          id={passwordId}
          type="password"
          autoComplete={signingUp ? 'new-password' : 'current-password'}
          aria-invalid={Boolean(errors.password)}
          aria-describedby={describedBy(passwordId)}
          {...register('password')}
        />
      </Field>

      {authenticate.error && (
        <p role="alert" className="text-sm text-expense">
          {errorText(authenticate.error)}
        </p>
      )}

      <Button type="submit" variant="primary" disabled={authenticate.isPending}>
        {authenticate.isPending ? t.forms[mode].pending : t.forms[mode].submit}
      </Button>
    </form>
  )
}
