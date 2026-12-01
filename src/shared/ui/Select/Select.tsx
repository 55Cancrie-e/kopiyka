import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'
import { controlClass } from '../Input/controlClass'

/** A native `<select>` styled like `Input`. Native keeps it accessible and mobile-friendly. */
export function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select className={cn(controlClass, 'pr-8', className)} {...props} />
}
