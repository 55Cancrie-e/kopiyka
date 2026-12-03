import { useErrorText, useT } from '@/shared/i18n'
import { Button } from '../Button'
import { messages } from './messages'

interface QueryErrorProps {
  error: Error
  /** Usually the query's `refetch`. */
  onRetry: () => void
}

/** Shown in place of a page's content when loading its data failed, with a way to try again. */
export function QueryError({ error, onRetry }: QueryErrorProps) {
  const t = useT(messages)
  const errorText = useErrorText()
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-expense/40 bg-expense/5 p-5"
    >
      <p className="font-semibold">{t.title}</p>
      <p className="text-sm text-muted">{errorText(error)}</p>
      <Button size="sm" onClick={onRetry}>
        {t.retry}
      </Button>
    </div>
  )
}
