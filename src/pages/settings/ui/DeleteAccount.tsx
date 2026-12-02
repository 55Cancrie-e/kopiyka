import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { deleteAccountSchema } from '@contract/auth'
import type { DeleteAccountInput } from '@/shared/api'
import { describedBy } from '@/shared/lib/a11y'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { Field } from '@/shared/ui/Field'
import { Input } from '@/shared/ui/Input'
import { useDeleteAccount } from '../model/useAccountActions'

/** "Delete account", confirmed with the password in a dialog. The app then becomes a new guest. */
export function DeleteAccount() {
  const [open, setOpen] = useState(false)
  const remove = useDeleteAccount()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DeleteAccountInput>({
    resolver: zodResolver(deleteAccountSchema),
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
        Delete account
      </Button>
      <Dialog open={open} onClose={close} title="Delete account?">
        <form
          onSubmit={handleSubmit((input) => remove.mutate(input))}
          noValidate
          className="flex flex-col gap-5"
        >
          <p className="text-muted">
            This deletes your account and everything in it. It can't be undone.
          </p>
          <Field label="Password" htmlFor="delete-password" error={errors.password?.message}>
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
              {remove.error.message}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button onClick={close}>Cancel</Button>
            <Button type="submit" variant="danger" disabled={remove.isPending}>
              Delete account
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  )
}
