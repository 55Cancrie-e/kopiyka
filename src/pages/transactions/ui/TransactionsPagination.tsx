import { Button } from '@/shared/ui/Button'
import { PAGE_SIZE } from '../model/filters'

interface TransactionsPaginationProps {
  /** Current page, starting at 1. */
  page: number
  pageCount: number
  /** How many transactions match the filters in total. */
  total: number
  onChange: (page: number) => void
}

/** "1–25 of 258" with Previous and Next. Render it only when there is more than one page. */
export function TransactionsPagination({
  page,
  pageCount,
  total,
  onChange,
}: TransactionsPaginationProps) {
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-4 text-sm">
      <p className="text-muted">
        {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}
      </p>
      <div className="flex items-center gap-2">
        <Button size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Previous
        </Button>
        <span className="px-1 text-muted">
          Page {page} of {pageCount}
        </span>
        <Button size="sm" disabled={page >= pageCount} onClick={() => onChange(page + 1)}>
          Next
        </Button>
      </div>
    </nav>
  )
}
