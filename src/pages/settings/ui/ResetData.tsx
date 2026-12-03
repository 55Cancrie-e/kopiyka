import { useState } from 'react'
import { useErrorText, useT } from '@/shared/i18n'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { type ResetKind, useResetData } from '../model/useResetData'
import { messages } from './messages'

/** "Load demo data" and "Clear all data", each behind a confirm dialog, with a status line after. */
export function ResetData() {
  const t = useT(messages)
  const errorText = useErrorText()
  const [pending, setPending] = useState<ResetKind | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const reset = useResetData({
    onDone: (kind) => {
      setPending(null)
      setDone(t.reset[kind].done)
    },
  })

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setPending('demo')}>{t.loadDemo}</Button>
        <Button variant="danger" onClick={() => setPending('empty')}>
          {t.clearAll}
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
        title={pending ? t.reset[pending].title : ''}
      >
        {pending && (
          <div className="flex flex-col gap-5">
            <p className="text-muted">{t.reset[pending].body}</p>
            {reset.error && (
              <p role="alert" className="text-sm text-expense">
                {errorText(reset.error)}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button onClick={() => setPending(null)}>{t.cancel}</Button>
              <Button
                variant="primary"
                disabled={reset.isPending}
                onClick={() => {
                  setDone(null)
                  reset.mutate(pending)
                }}
              >
                {t.reset[pending].confirm}
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </>
  )
}
