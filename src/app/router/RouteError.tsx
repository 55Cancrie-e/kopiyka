import { isRouteErrorResponse, useRouteError } from 'react-router'
import { useErrorText, useT } from '@/shared/i18n'
import { Button } from '@/shared/ui/Button'
import { messages } from './messages'

/** Catches a crash anywhere in the page tree and offers a reload instead of a blank screen. */
export function RouteError() {
  const error = useRouteError()
  const t = useT(messages)
  const errorText = useErrorText()
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? errorText(error)
      : t.unknown

  return (
    <div role="alert" className="mx-auto flex max-w-xl flex-col items-start gap-4 px-4 py-16">
      <h1 className="text-2xl font-semibold">{t.title}</h1>
      <p className="text-muted">{message}</p>
      <Button variant="primary" onClick={() => window.location.reload()}>
        {t.reload}
      </Button>
    </div>
  )
}
