import { Pencil } from 'lucide-react'
import type { Category } from '@/entities/category'
import { useT } from '@/shared/i18n'
import { Button } from '@/shared/ui/Button'
import { messages } from '../model/messages'

/** The pencil button at the end of a category row. */
export function EditCategoryButton({
  category,
  onClick,
}: {
  category: Category
  onClick: () => void
}) {
  const t = useT(messages)
  return (
    <Button variant="ghost" size="icon" aria-label={t.edit(category.name)} onClick={onClick}>
      <Pencil className="size-4" aria-hidden />
    </Button>
  )
}
