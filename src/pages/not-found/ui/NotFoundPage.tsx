import { Link } from 'react-router'

/** Shown for any address the app does not know. */
export function NotFoundPage() {
  return (
    <div className="flex flex-col items-start gap-4 py-12">
      <h1 className="text-3xl font-semibold">This page doesn't exist</h1>
      <p className="text-muted">The link may be old, or there's a typo in the address.</p>
      <Link to="/" className="font-medium text-brass underline underline-offset-4">
        Go to the dashboard
      </Link>
    </div>
  )
}
