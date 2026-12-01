import { Pencil } from 'lucide-react'
import type { Category } from '@/entities/category'
import { Button } from '@/shared/ui/Button'

/** The pencil button at the end of a category row. */
export function EditCategoryButton({
  category,
  onClick,
}: {
  category: Category
  onClick: () => void
}) {
  return (
    <Button variant="ghost" size="icon" aria-label={`Edit ${category.name}`} onClick={onClick}>
      <Pencil className="size-4" aria-hidden />
    </Button>
  )
}
