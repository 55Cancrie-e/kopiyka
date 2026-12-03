import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { useT } from '@/shared/i18n'
import { Button } from '../Button'
import { messages } from './messages'

interface DialogProps {
  open: boolean
  /** Called on Escape, the close button and a click on the backdrop. */
  onClose: () => void
  /** Shown as the heading and used as the dialog's accessible name. */
  title: string
  children: ReactNode
}

/**
 * Modal built on the native <dialog> element: focus trapping, Escape to close
 * and the backdrop come from the browser. Mark the first field with `data-autofocus`.
 */
export function Dialog({ open, onClose, title, children }: DialogProps) {
  const t = useT(messages)
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const pressedBackdrop = useRef(false)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      // React's autoFocus runs before the dialog is shown, so focus the marked field here.
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    }
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onPointerDown={(event) => {
        pressedBackdrop.current = event.target === event.currentTarget
      }}
      onClick={(event) => {
        // A click on the <dialog> itself (not its content) means the backdrop was clicked.
        // Selecting text in a field and releasing outside must not close the form.
        if (pressedBackdrop.current && event.target === event.currentTarget) onClose()
        pressedBackdrop.current = false
      }}
      className="m-auto w-[min(100%-2rem,30rem)] rounded-2xl border border-line bg-surface p-0 text-ink"
    >
      {open && (
        <div className="p-5 sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-4">
            <h2 id={titleId} className="text-lg font-semibold">
              {title}
            </h2>
            <Button variant="ghost" size="icon" aria-label={t.close} onClick={onClose}>
              <X className="size-4" aria-hidden />
            </Button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  )
}
