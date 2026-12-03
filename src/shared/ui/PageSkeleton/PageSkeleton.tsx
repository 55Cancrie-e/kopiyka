import { useT } from '@/shared/i18n'
import { Skeleton } from '../Skeleton'
import { messages } from './messages'

/** A whole page's loading state: a heading and two blocks. Also used while a route's code loads. */
export function PageSkeleton() {
  const t = useT(messages)
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label={t.loading}>
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-32" />
      <Skeleton className="h-64" />
    </div>
  )
}
