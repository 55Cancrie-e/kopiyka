import type { Category } from '@/entities/category'
import { useT } from '@/shared/i18n'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'
import { SegmentedControl } from '@/shared/ui/SegmentedControl'
import { Select } from '@/shared/ui/Select'
import { hasActiveFilters, type SortOrder, type TransactionFilters } from '../model/filters'
import { messages } from './messages'
import { SearchInput } from './SearchInput'

interface Props {
  filters: TransactionFilters
  categories: Category[]
  onChange: (patch: Partial<TransactionFilters>) => void
  onReset: () => void
}

/** Search, type, category, date range and sort for the transactions list. */
export function TransactionFiltersBar({ filters, categories, onChange, onReset }: Props) {
  const t = useT(messages)
  const visibleCategories = categories.filter(
    (category) => filters.type === 'all' || category.type === filters.type,
  )

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-3">
        <SearchInput value={filters.query} onSearch={(query) => onChange({ query })} />
        <SegmentedControl
          name="filter-type"
          legend={t.type}
          hideLegend
          value={filters.type}
          onChange={(type) => onChange({ type, categoryId: null })}
          options={[
            { value: 'all', label: t.all },
            { value: 'expense', label: t.expenses },
            { value: 'income', label: t.income },
          ]}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-end">
        <label className="col-span-2 flex flex-col gap-1 text-sm sm:w-48">
          <span className="text-muted">{t.category}</span>
          <Select
            value={
              visibleCategories.some((category) => category.id === filters.categoryId)
                ? (filters.categoryId ?? '')
                : ''
            }
            onChange={(event) => onChange({ categoryId: event.target.value || null })}
          >
            <option value="">{t.allCategories}</option>
            {visibleCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
        </label>
        <label className="flex flex-col gap-1 text-sm sm:w-40">
          <span className="text-muted">{t.from}</span>
          <Input
            type="date"
            value={filters.from ?? ''}
            max={filters.to ?? undefined}
            onChange={(event) => onChange({ from: event.target.value || null })}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm sm:w-40">
          <span className="text-muted">{t.to}</span>
          <Input
            type="date"
            value={filters.to ?? ''}
            min={filters.from ?? undefined}
            onChange={(event) => onChange({ to: event.target.value || null })}
          />
        </label>
        <label className="col-span-2 flex flex-col gap-1 text-sm sm:w-44">
          <span className="text-muted">{t.sort}</span>
          <Select
            value={filters.sort}
            onChange={(event) => onChange({ sort: event.target.value as SortOrder })}
          >
            {Object.entries(t.sortOptions).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </label>
        {hasActiveFilters(filters) && (
          <Button variant="ghost" className="col-span-2 justify-self-start" onClick={onReset}>
            {t.clearFilters}
          </Button>
        )}
      </div>
    </div>
  )
}
