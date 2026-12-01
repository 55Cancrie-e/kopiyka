import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'
import { controlClass } from './controlClass'

/** A text, number or date input in the app's style. Accepts every native `<input>` prop. */
export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(controlClass, className)} {...props} />
}
