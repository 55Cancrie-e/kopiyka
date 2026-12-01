import { cn } from '@/shared/lib/cn'

interface CategoryDotProps {
  /** The category's colour. */
  color: string
  /** `sm` sits next to body text in lists, `md` next to headings. */
  size?: 'sm' | 'md'
}

/** The coloured dot that marks a category in lists. Decorative: the name next to it carries the meaning. */
export function CategoryDot({ color, size = 'sm' }: CategoryDotProps) {
  return (
    <span
      aria-hidden
      className={cn('shrink-0 rounded-full', size === 'md' ? 'size-3' : 'size-2.5')}
      style={{ background: color }}
    />
  )
}
