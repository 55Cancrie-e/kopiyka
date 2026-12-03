import type { Category } from '@/entities/category'
import { useT } from '@/shared/i18n'
import { Dialog } from '@/shared/ui/Dialog'
import { CategoryForm } from './CategoryForm'
import { messages } from '../model/messages'

interface CategoryDialogProps {
  open: boolean
  onClose: () => void
  /** Pass a category to edit it, or leave empty to add a new one. */
  category?: Category | null
  /** All categories, to check that the name is not taken. */
  categories: Category[]
  /** A category with transactions can't switch between income and expense. */
  inUse: boolean
}

/** The add / edit category dialog on the budgets page. */
export function CategoryDialog({
  open,
  onClose,
  category,
  categories,
  inUse,
}: CategoryDialogProps) {
  const t = useT(messages)
  return (
    <Dialog open={open} onClose={onClose} title={category ? t.editCategory : t.addCategory}>
      <CategoryForm category={category} categories={categories} inUse={inUse} onDone={onClose} />
    </Dialog>
  )
}
