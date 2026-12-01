import type { ReactNode } from 'react'
import { describedBy } from '@/shared/lib/a11y'
import { cn } from '@/shared/lib/cn'

interface FieldProps {
  label: string
  /** The id of the control inside, so the label points at it. */
  htmlFor: string
  /** Shown in red under the control. Takes the place of `hint`. */
  error?: string
  hint?: string
  className?: string
  children: ReactNode
}

/**
 * A form row: label, control and a message underneath.
 * Pass `aria-describedby={describedBy(id)}` to the control so screen readers read the message.
 */
export function Field({ label, htmlFor, error, hint, className, children }: FieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p id={describedBy(htmlFor)} className="text-sm text-expense">
          {error}
        </p>
      ) : hint ? (
        <p id={describedBy(htmlFor)} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
