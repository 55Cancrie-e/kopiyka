import { cn } from '@/shared/lib/cn'

interface ProgressBarProps {
  /** 0..1, values above 1 are drawn full and marked as over the limit. */
  value: number
  /** Bar colour while under the limit. Over the limit it turns the expense colour. */
  color: string
  /** Accessible name, e.g. the category the bar belongs to. */
  label: string
  className?: string
}

/** A thin progress bar for budgets. Screen readers hear the percentage and whether it is over the limit. */
export function ProgressBar({ value, color, label, className }: ProgressBarProps) {
  const over = value > 1
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.min(100, Math.round(value * 100))}
      aria-valuetext={
        over ? `${Math.round(value * 100)}%, over the limit` : `${Math.round(value * 100)}%`
      }
      className={cn('h-2 overflow-hidden rounded-full bg-sunken', className)}
    >
      <div
        className="h-full rounded-full transition-[width] duration-500"
        style={{
          width: `${Math.min(value, 1) * 100}%`,
          background: over ? 'var(--expense)' : color,
        }}
      />
    </div>
  )
}
