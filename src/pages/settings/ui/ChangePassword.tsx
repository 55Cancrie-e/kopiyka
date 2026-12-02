import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { changePasswordSchema } from '@contract/auth'
import type { ChangePasswordInput } from '@/shared/api'
import { describedBy } from '@/shared/lib/a11y'
import { Button } from '@/shared/ui/Button'
import { Field } from '@/shared/ui/Field'
import { Input } from '@/shared/ui/Input'
import { useChangePassword } from '../model/useAccountActions'

/** Current and new password. Other browsers signed in to the account are signed out. */
export function ChangePassword() {
  const change = useChangePassword()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { current: '', next: '' },
  })

  return (
    <form
      onSubmit={handleSubmit((input) => change.mutate(input, { onSuccess: () => reset() }))}
      noValidate
      className="flex max-w-sm flex-col gap-4"
    >
      <Field label="Current password" htmlFor="current-password" error={errors.current?.message}>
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
        label="New password"
        htmlFor="new-password"
        hint="At least 8 characters"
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
          {change.error.message}
        </p>
      )}
      {change.isSuccess && (
        <p role="status" className="text-sm text-income">
          Password changed.
        </p>
      )}
      <div>
        <Button type="submit" disabled={change.isPending}>
          Change password
        </Button>
      </div>
    </form>
  )
}
