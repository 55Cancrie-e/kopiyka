import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useAuthSchemas } from '@/features/auth'
import type { DeleteAccountInput } from '@/shared/api'
import { useErrorText, useT } from '@/shared/i18n'
import { describedBy } from '@/shared/lib/a11y'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { Field } from '@/shared/ui/Field'
import { Input } from '@/shared/ui/Input'
import { useDeleteAccount } from '../model/useAccountActions'
import { messages } from './messages'

/** "Delete account", confirmed with the password in a dialog. The app then becomes a new guest. */
export function DeleteAccount() {
  const t = useT(messages)
  const errorText = useErrorText()
  const schemas = useAuthSchemas()
  const [open, setOpen] = useState(false)
  const remove = useDeleteAccount()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DeleteAccountInput>({
    resolver: zodResolver(schemas.deleteAccount),
    defaultValues: { password: '' },
  })
  const close = () => {
    setOpen(false)
    reset()
    remove.reset()
  }

  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        {t.deleteAccount}
      </Button>
      <Dialog open={open} onClose={close} title={t.deleteTitle}>
        <form
          onSubmit={handleSubmit((input) => remove.mutate(input))}
          noValidate
          className="flex flex-col gap-5"
        >
          <p className="text-muted">{t.deleteText}</p>
          <Field label={t.password} htmlFor="delete-password" error={errors.password?.message}>
            <Input
              id="delete-password"
              type="password"
              autoComplete="current-password"
              data-autofocus
              aria-invalid={Boolean(errors.password)}
              aria-describedby={describedBy('delete-password')}
              {...register('password')}
            />
          </Field>
          {remove.error && (
            <p role="alert" className="text-sm text-expense">
              {errorText(remove.error, { invalid_credentials: t.wrongPassword })}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button onClick={close}>{t.cancel}</Button>
            <Button type="submit" variant="danger" disabled={remove.isPending}>
              {t.deleteAccount}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  )
}
