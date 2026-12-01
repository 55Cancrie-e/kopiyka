import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { type ResetKind, useResetData } from '../model/useResetData'

const RESET_COPY: Record<ResetKind, { title: string; body: string; confirm: string }> = {
  demo: {
    title: 'Load demo data?',
    body: 'Your transactions and categories will be replaced with eight months of sample data.',
    confirm: 'Load demo data',
  },
  empty: {
    title: 'Clear all data?',
    body: 'All transactions and custom categories will be removed from this browser. The default categories stay. This cannot be undone.',
    confirm: 'Clear data',
  },
}

/** "Load demo data" and "Clear all data", each behind a confirm dialog, with a status line after. */
export function ResetData() {
  const [pending, setPending] = useState<ResetKind | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const reset = useResetData({
    onDone: (kind) => {
      setPending(null)
      setDone(kind === 'demo' ? 'Demo data loaded.' : 'All data cleared.')
    },
  })

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setPending('demo')}>Load demo data</Button>
        <Button variant="danger" onClick={() => setPending('empty')}>
          Clear all data
        </Button>
      </div>
      {done && (
        <p role="status" className="text-sm text-income">
          {done}
        </p>
      )}

      <Dialog
        open={pending !== null}
        onClose={() => setPending(null)}
        title={pending ? RESET_COPY[pending].title : ''}
      >
        {pending && (
          <div className="flex flex-col gap-5">
            <p className="text-muted">{RESET_COPY[pending].body}</p>
            {reset.error && (
              <p role="alert" className="text-sm text-expense">
                {reset.error.message}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button onClick={() => setPending(null)}>Cancel</Button>
              <Button
                variant="primary"
                disabled={reset.isPending}
                onClick={() => {
                  setDone(null)
                  reset.mutate(pending)
                }}
              >
                {RESET_COPY[pending].confirm}
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </>
  )
}
