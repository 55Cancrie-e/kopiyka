import { type Category, CategoryDot } from '@/entities/category'

/** Colour dot and name; takes the free space in a row and truncates long names. */
export function CategoryName({ category }: { category: Category }) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2.5">
      <CategoryDot color={category.color} size="md" />
      <span className="truncate font-medium">{category.name}</span>
    </span>
  )
}
