import { Search } from 'lucide-react'
import { useEffect, useEffectEvent, useState } from 'react'
import type { Category } from '@/entities/category'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'
import { SegmentedControl } from '@/shared/ui/SegmentedControl'
import { Select } from '@/shared/ui/Select'
import { hasActiveFilters, SORT_OPTIONS, type SortOrder, type TransactionFilters } from './filters'

interface Props {
  filters: TransactionFilters
  categories: Category[]
  onChange: (patch: Partial<TransactionFilters>) => void
  onReset: () => void
}

const SEARCH_DELAY_MS = 250

export function TransactionFiltersBar({ filters, categories, onChange, onReset }: Props) {
  const visibleCategories = categories.filter(
    (category) => filters.type === 'all' || category.type === filters.type,
  )

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-3">
        <SearchInput value={filters.query} onSearch={(query) => onChange({ query })} />
        <SegmentedControl
          name="filter-type"
          legend="Type"
          hideLegend
          value={filters.type}
          onChange={(type) => onChange({ type, categoryId: null })}
          options={[
            { value: 'all', label: 'All' },
            { value: 'expense', label: 'Expenses' },
            { value: 'income', label: 'Income' },
          ]}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-end">
        <label className="col-span-2 flex flex-col gap-1 text-sm sm:w-48">
          <span className="text-muted">Category</span>
          <Select
            value={
              visibleCategories.some((category) => category.id === filters.categoryId)
                ? (filters.categoryId ?? '')
                : ''
            }
            onChange={(event) => onChange({ categoryId: event.target.value || null })}
          >
            <option value="">All categories</option>
            {visibleCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
        </label>
        <label className="flex flex-col gap-1 text-sm sm:w-40">
          <span className="text-muted">From</span>
          <Input
            type="date"
            value={filters.from ?? ''}
            max={filters.to ?? undefined}
            onChange={(event) => onChange({ from: event.target.value || null })}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm sm:w-40">
          <span className="text-muted">To</span>
          <Input
            type="date"
            value={filters.to ?? ''}
            min={filters.from ?? undefined}
            onChange={(event) => onChange({ to: event.target.value || null })}
          />
        </label>
        <label className="col-span-2 flex flex-col gap-1 text-sm sm:w-44">
          <span className="text-muted">Sort</span>
          <Select
            value={filters.sort}
            onChange={(event) => onChange({ sort: event.target.value as SortOrder })}
          >
            {Object.entries(SORT_OPTIONS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </label>
        {hasActiveFilters(filters) && (
          <Button variant="ghost" className="col-span-2 justify-self-start" onClick={onReset}>
            Clear filters
          </Button>
        )}
      </div>
    </div>
  )
}

/** Keeps typing snappy and only writes to the URL once the user pauses. */
function SearchInput({ value, onSearch }: { value: string; onSearch: (value: string) => void }) {
  const [draft, setDraft] = useState(value)
  const [previousValue, setPreviousValue] = useState(value)

  // Follow outside changes, e.g. "Clear filters" or the back button.
  if (value !== previousValue) {
    setPreviousValue(value)
    if (value !== draft.trim()) setDraft(value)
  }

  const search = useEffectEvent((query: string) => onSearch(query))

  useEffect(() => {
    const query = draft.trim()
    if (query === value) return
    const timer = setTimeout(() => search(query), SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [draft, value])

  return (
    <div className="relative min-w-0 flex-1 basis-56">
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
        aria-hidden
      />
      <Input
        type="search"
        aria-label="Search notes and categories"
        placeholder="Search notes and categories"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        className="pl-9"
      />
    </div>
  )
}
