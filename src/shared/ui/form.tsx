import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { describedBy } from './describedBy'

const controlClass =
  'h-10 w-full rounded-lg border border-line bg-surface px-3 text-ink placeholder:text-muted/70 aria-invalid:border-expense disabled:opacity-60'

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(controlClass, className)} {...props} />
}

export function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select className={cn(controlClass, 'pr-8', className)} {...props} />
}

interface FieldProps {
  label: string
  htmlFor: string
  error?: string
  hint?: string
  className?: string
  children: ReactNode
}

/** Label, control and a message underneath. Pass `aria-describedby={describedBy(id)}` to the control. */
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

interface SegmentedOption<T extends string> {
  value: T
  label: string
}

interface SegmentedControlProps<T extends string> {
  name: string
  legend: string
  options: SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
  disabled?: boolean
  hideLegend?: boolean
}

/** A radio group that looks like a pill switch. */
export function SegmentedControl<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  disabled,
  hideLegend,
}: SegmentedControlProps<T>) {
  return (
    <fieldset disabled={disabled} className="flex flex-col gap-1.5">
      <legend className={cn('mb-1.5 text-sm font-medium', hideLegend && 'sr-only')}>
        {legend}
      </legend>
      <div className="inline-flex w-fit rounded-full border border-line bg-sunken p-0.5">
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              'cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors has-focus-visible:outline-2 has-focus-visible:outline-brass',
              option.value === value
                ? 'bg-surface text-ink shadow-sm'
                : 'text-muted hover:text-ink',
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
