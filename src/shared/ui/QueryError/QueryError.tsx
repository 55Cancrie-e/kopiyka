import { Button } from '../Button'

interface QueryErrorProps {
  error: Error
  /** Usually the query's `refetch`. */
  onRetry: () => void
}

/** Shown in place of a page's content when loading its data failed, with a way to try again. */
export function QueryError({ error, onRetry }: QueryErrorProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-expense/40 bg-expense/5 p-5"
    >
      <p className="font-semibold">Couldn't load your data.</p>
      <p className="text-sm text-muted">{error.message}</p>
      <Button size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}
