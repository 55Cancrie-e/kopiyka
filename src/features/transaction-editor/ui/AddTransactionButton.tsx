import { Plus } from 'lucide-react'
import { Button } from '@/shared/ui/Button'

/**
 * "Add transaction", pinned to the bottom right of the screen so it stays in reach while the
 * page scrolls. It lines up with the right edge of the page content on wide screens.
 */
export function AddTransactionButton({ onClick }: { onClick: () => void }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto flex max-w-6xl justify-end px-4 pb-4 sm:px-6 sm:pb-6">
      <Button variant="primary" className="pointer-events-auto shadow-lg" onClick={onClick}>
        <Plus className="size-4" aria-hidden />
        Add transaction
      </Button>
    </div>
  )
}
