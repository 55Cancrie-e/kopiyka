import { Link, Navigate } from 'react-router'
import { useSessionUser } from '@/entities/session'
import { AuthForm } from '@/features/auth'
import { useT } from '@/shared/i18n'
import { messages } from './messages'

/** Opens an account in this browser. Members are sent to the dashboard. */
export function SignInPage() {
  const t = useT(messages)
  if (useSessionUser()?.kind === 'member') return <Navigate to="/" replace />

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6 py-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">{t.title}</h1>
        <p className="text-muted">{t.text}</p>
      </div>
      <AuthForm mode="sign-in" />
      <p className="text-sm text-muted">
        {t.newHere}{' '}
        <Link to="/sign-up" className="font-medium text-brass underline underline-offset-4">
          {t.createAccount}
        </Link>
      </p>
    </div>
  )
}
