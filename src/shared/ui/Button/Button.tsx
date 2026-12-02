import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'
import { buttonClass, type ButtonLook } from './buttonClass'

/** Every native `<button>` prop, plus the look. */
export type ButtonProps = ComponentProps<'button'> & ButtonLook

/** The pill-shaped button used everywhere. Defaults to `type="button"` so it never submits a form by accident. */
export function Button({ variant, size, type = 'button', className, ...props }: ButtonProps) {
  return <button type={type} className={cn(buttonClass({ variant, size }), className)} {...props} />
}
