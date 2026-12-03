import { useEffect } from 'react'
import { Link } from 'react-router'
import { useSessionUser } from '@/entities/session'
import { useT } from '@/shared/i18n'
import { useSettings } from '@/shared/preferences'
import { Button, buttonClass } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { messages } from '../model/messages'

/**
 * Says that a member's session ended (it expired, or the account was signed out elsewhere) and
 * the app is now a guest. The browser remembers a member was here until the notice is closed;
 * signing out or deleting the account on purpose clears that first, so they see nothing.
 */
export function SignedOutNotice() {
  const kind = useSessionUser()?.kind
  const t = useT(messages)
  const wasMember = useSettings((state) => state.wasMember)
  const setWasMember = useSettings((state) => state.setWasMember)

  useEffect(() => {
    if (kind === 'member' && !wasMember) setWasMember(true)
  }, [kind, wasMember, setWasMember])

  const close = () => setWasMember(false)
  return (
    <Dialog open={kind === 'guest' && wasMember} onClose={close} title={t.signedOutTitle}>
      <p className="text-muted">{t.signedOutText}</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button onClick={close}>{t.notNow}</Button>
        <Link to="/sign-in" onClick={close} className={buttonClass({ variant: 'primary' })}>
          {t.signIn}
        </Link>
      </div>
    </Dialog>
  )
}
