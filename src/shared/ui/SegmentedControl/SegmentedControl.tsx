import { cn } from '@/shared/lib/cn'

interface SegmentedOption<T extends string> {
  value: T
  label: string
  /** The language of the label, when it differs from the page's (e.g. «Українська» on an English page). */
  lang?: string
}

interface SegmentedControlProps<T extends string> {
  /** Radio group name; must be unique on the page. */
  name: string
  /** Group label. Read by screen readers even when hidden. */
  legend: string
  options: SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
  disabled?: boolean
  /** Hide the legend visually when the options speak for themselves. */
  hideLegend?: boolean
}

/**
 * A radio group that looks like a pill switch. Real radio inputs underneath, so arrow keys
 * and screen readers work without extra code.
 */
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
            lang={option.lang}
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
