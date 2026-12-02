import { Link } from 'react-router'
import { useSessionUser } from '@/entities/session'
import { SignOutButton } from '@/features/auth'
import { buttonClass } from '@/shared/ui/Button'
import { ChangePassword } from './ChangePassword'
import { DeleteAccount } from './DeleteAccount'
import { SettingsSection } from './SettingsSection'

/** A guest is invited to create an account; a member manages theirs. */
export function AccountSection() {
  const user = useSessionUser()
  if (!user) return null

  if (user.kind === 'guest') {
    return (
      <SettingsSection
        title="Account"
        description="Your data lives in this browser only. Create an account to keep it and open it on other devices."
      >
        <div>
          <Link to="/sign-up" className={buttonClass({ variant: 'primary' })}>
            Create account
          </Link>
        </div>
      </SettingsSection>
    )
  }

  return (
    <SettingsSection title="Account">
      <p className="text-sm text-muted">
        Signed in as <span className="font-medium text-ink">{user.email}</span>
      </p>
      <ChangePassword />
      <div className="flex flex-wrap items-center gap-2">
        <SignOutButton />
        <DeleteAccount />
      </div>
    </SettingsSection>
  )
}
