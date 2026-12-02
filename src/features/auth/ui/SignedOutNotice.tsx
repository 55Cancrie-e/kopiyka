import { useEffect } from 'react'
import { Link } from 'react-router'
import { useSessionUser } from '@/entities/session'
import { useSettings } from '@/shared/preferences'
import { Button, buttonClass } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'

/**
 * Says that a member's session ended (it expired, or the account was signed out elsewhere) and
 * the app is now a guest. The browser remembers a member was here until the notice is closed;
 * signing out or deleting the account on purpose clears that first, so they see nothing.
 */
export function SignedOutNotice() {
  const kind = useSessionUser()?.kind
  const wasMember = useSettings((state) => state.wasMember)
  const setWasMember = useSettings((state) => state.setWasMember)

  useEffect(() => {
    if (kind === 'member' && !wasMember) setWasMember(true)
  }, [kind, wasMember, setWasMember])

  const close = () => setWasMember(false)
  return (
    <Dialog open={kind === 'guest' && wasMember} onClose={close} title="You've been signed out">
      <p className="text-muted">Sign in to see your data.</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button onClick={close}>Not now</Button>
        <Link to="/sign-in" onClick={close} className={buttonClass({ variant: 'primary' })}>
          Sign in
        </Link>
      </div>
    </Dialog>
  )
}
