import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { Button } from '@/shared/ui/Button'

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

export function RouteError() {
  const error = useRouteError()
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'Unknown error'

  return (
    <div role="alert" className="mx-auto flex max-w-xl flex-col items-start gap-4 px-4 py-16">
      <h1 className="text-2xl font-semibold">Something broke on this page</h1>
      <p className="text-muted">{message}</p>
      <Button variant="primary" onClick={() => window.location.reload()}>
        Reload the page
      </Button>
    </div>
  )
}
