import type { Category } from '@/entities/category'
import { cn } from '@/shared/lib/cn'
import { Money } from '@/shared/ui/Money'
import { ProgressBar } from '@/shared/ui/ProgressBar'
import { CategoryName } from './CategoryName'
import { EditCategoryButton } from './EditCategoryButton'

/** An expense category with this month's spending and, when it has a limit, a progress bar and what is left. */
export function ExpenseRow({
  category,
  spent,
  onEdit,
}: {
  category: Category
  spent: number
  onEdit: () => void
}) {
  const limit = category.budget
  const ratio = limit ? spent / limit : 0
  const left = limit ? limit - spent : 0

  return (
    <li className="flex flex-col gap-2.5 px-4 py-3">
      <div className="flex items-center gap-3">
        <CategoryName category={category} />
        <span className="text-sm text-muted">
          <Money value={spent} className="font-medium text-ink" />
          {limit ? (
            <>
              {' '}
              of <Money value={limit} />
            </>
          ) : (
            ' spent, no limit'
          )}
        </span>
        <EditCategoryButton category={category} onClick={onEdit} />
      </div>
      {limit ? (
        <div className="flex items-center gap-3 pr-12">
          <ProgressBar
            value={ratio}
            color={category.color}
            label={`${category.name} budget used`}
            className="flex-1"
          />
          <span
            className={cn(
              'w-32 shrink-0 text-right text-sm',
              ratio > 1 ? 'text-expense' : 'text-muted',
            )}
          >
            {left >= 0 ? (
              <>
                <Money value={left} /> left
              </>
            ) : (
              <>
                <Money value={-left} /> over
              </>
            )}
          </span>
        </div>
      ) : null}
    </li>
  )
}
