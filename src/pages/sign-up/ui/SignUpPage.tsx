import { Link, Navigate } from 'react-router'
import { useSessionUser } from '@/entities/session'
import { AuthForm } from '@/features/auth'

/** Turns this browser's guest workspace into an account. Members are sent to the dashboard. */
export function SignUpPage() {
  if (useSessionUser()?.kind === 'member') return <Navigate to="/" replace />

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6 py-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Create account</h1>
        <p className="text-muted">Everything you've added here stays and becomes yours.</p>
      </div>
      <AuthForm mode="sign-up" />
      <p className="text-sm text-muted">
        Already have an account?{' '}
        <Link to="/sign-in" className="font-medium text-brass underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </div>
  )
}
