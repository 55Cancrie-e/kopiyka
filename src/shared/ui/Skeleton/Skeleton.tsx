import { cn } from '@/shared/lib/cn'

/** A pulsing grey block that stands in for content while it loads. Size it with `className`. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('animate-pulse rounded-lg bg-sunken', className)} />
}
