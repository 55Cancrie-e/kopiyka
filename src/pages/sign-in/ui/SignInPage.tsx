import { Link, Navigate } from 'react-router'
import { useSessionUser } from '@/entities/session'
import { AuthForm } from '@/features/auth'

/** Opens an account in this browser. Members are sent to the dashboard. */
export function SignInPage() {
  if (useSessionUser()?.kind === 'member') return <Navigate to="/" replace />

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6 py-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
        <p className="text-muted">Anything added in this browser as a guest will be deleted.</p>
      </div>
      <AuthForm mode="sign-in" />
      <p className="text-sm text-muted">
        New here?{' '}
        <Link to="/sign-up" className="font-medium text-brass underline underline-offset-4">
          Create account
        </Link>
      </p>
    </div>
  )
}
