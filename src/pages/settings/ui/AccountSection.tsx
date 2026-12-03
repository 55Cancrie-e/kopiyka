import { Link } from 'react-router'
import { useSessionUser } from '@/entities/session'
import { SignOutButton } from '@/features/auth'
import { useT } from '@/shared/i18n'
import { buttonClass } from '@/shared/ui/Button'
import { ChangePassword } from './ChangePassword'
import { DeleteAccount } from './DeleteAccount'
import { messages } from './messages'
import { SettingsSection } from './SettingsSection'

/** A guest is invited to create an account; a member manages theirs. */
export function AccountSection() {
  const t = useT(messages)
  const user = useSessionUser()
  if (!user) return null

  if (user.kind === 'guest') {
    return (
      <SettingsSection title={t.account} description={t.guestText}>
        <div>
          <Link to="/sign-up" className={buttonClass({ variant: 'primary' })}>
            {t.createAccount}
          </Link>
        </div>
      </SettingsSection>
    )
  }

  return (
    <SettingsSection title={t.account}>
      <p className="text-sm text-muted">
        {t.signedInAs} <span className="font-medium text-ink">{user.email}</span>
      </p>
      <ChangePassword />
      <div className="flex flex-wrap items-center gap-2">
        <SignOutButton />
        <DeleteAccount />
      </div>
    </SettingsSection>
  )
}
