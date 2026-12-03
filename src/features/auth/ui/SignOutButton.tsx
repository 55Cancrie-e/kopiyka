import { useErrorText, useT } from '@/shared/i18n'
import { Button } from '@/shared/ui/Button'
import { messages } from '../model/messages'
import { useSignOut } from '../model/useAuth'

/** Ends the session; the app carries on as a fresh guest. */
export function SignOutButton({ size }: { size?: 'sm' | 'md' }) {
  const t = useT(messages)
  const errorText = useErrorText()
  const signOut = useSignOut()
  return (
    <>
      <Button size={size} disabled={signOut.isPending} onClick={() => signOut.mutate()}>
        {t.signOut}
      </Button>
      {signOut.error && (
        <span role="alert" className="text-sm text-expense">
          {errorText(signOut.error)}
        </span>
      )}
    </>
  )
}
