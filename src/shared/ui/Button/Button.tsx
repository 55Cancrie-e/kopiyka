import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'

const variants = {
  primary: 'bg-brass font-semibold text-brass-ink hover:brightness-105 active:brightness-95',
  secondary: 'border border-line bg-surface text-ink hover:bg-sunken',
  ghost: 'text-ink hover:bg-sunken',
  danger: 'text-expense hover:bg-expense/10',
} as const

const sizes = {
  md: 'h-10 gap-2 px-4 text-sm',
  sm: 'h-8 gap-1.5 px-3 text-sm',
  icon: 'size-9 justify-center',
} as const

/** Every native `<button>` prop, plus the look. */
export type ButtonProps = ComponentProps<'button'> & {
  /** `primary` for the main action on a screen, `danger` for destructive ones. Defaults to `secondary`. */
  variant?: keyof typeof variants
  /** `icon` makes a round button for a single icon; give it an `aria-label`. */
  size?: keyof typeof sizes
}

/** The pill-shaped button used everywhere. Defaults to `type="button"` so it never submits a form by accident. */
export function Button({
  variant = 'secondary',
  size = 'md',
  type = 'button',
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex shrink-0 items-center rounded-full font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  )
}
