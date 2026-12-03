import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useAuthSchemas } from '@/features/auth'
import type { ChangePasswordInput } from '@/shared/api'
import { useErrorText, useT } from '@/shared/i18n'
import { describedBy } from '@/shared/lib/a11y'
import { Button } from '@/shared/ui/Button'
import { Field } from '@/shared/ui/Field'
import { Input } from '@/shared/ui/Input'
import { useChangePassword } from '../model/useAccountActions'
import { messages } from './messages'

/** Current and new password. Other browsers signed in to the account are signed out. */
export function ChangePassword() {
  const t = useT(messages)
  const errorText = useErrorText()
  const schemas = useAuthSchemas()
  const change = useChangePassword()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(schemas.changePassword),
    defaultValues: { current: '', next: '' },
  })

  return (
    <form
      onSubmit={handleSubmit((input) => change.mutate(input, { onSuccess: () => reset() }))}
      noValidate
      className="flex max-w-sm flex-col gap-4"
    >
      <Field label={t.currentPassword} htmlFor="current-password" error={errors.current?.message}>
        <Input
          id="current-password"
          type="password"
          autoComplete="current-password"
          aria-invalid={Boolean(errors.current)}
          aria-describedby={describedBy('current-password')}
          {...register('current')}
        />
      </Field>
      <Field
        label={t.newPassword}
        htmlFor="new-password"
        hint={t.passwordHint}
        error={errors.next?.message}
      >
        <Input
          id="new-password"
          type="password"
          autoComplete="new-password"
          aria-invalid={Boolean(errors.next)}
          aria-describedby={describedBy('new-password')}
          {...register('next')}
        />
      </Field>
      {change.error && (
        <p role="alert" className="text-sm text-expense">
          {errorText(change.error, { invalid_credentials: t.wrongPassword })}
        </p>
      )}
      {change.isSuccess && (
        <p role="status" className="text-sm text-income">
          {t.passwordChanged}
        </p>
      )}
      <div>
        <Button type="submit" disabled={change.isPending}>
          {t.changePassword}
        </Button>
      </div>
    </form>
  )
}
