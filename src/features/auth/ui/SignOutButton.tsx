import { Button } from '@/shared/ui/Button'
import { useSignOut } from '../model/useAuth'

/** Ends the session; the app carries on as a fresh guest. */
export function SignOutButton({ size }: { size?: 'sm' | 'md' }) {
  const signOut = useSignOut()
  return (
    <>
      <Button size={size} disabled={signOut.isPending} onClick={() => signOut.mutate()}>
        Sign out
      </Button>
      {signOut.error && (
        <span role="alert" className="text-sm text-expense">
          {signOut.error.message}
        </span>
      )}
    </>
  )
}
