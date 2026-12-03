import { Search } from 'lucide-react'
import { useEffect, useEffectEvent, useState } from 'react'
import { useT } from '@/shared/i18n'
import { Input } from '@/shared/ui/Input'
import { messages } from './messages'

const SEARCH_DELAY_MS = 250

/** Keeps typing snappy and only writes to the URL once the user pauses. */
export function SearchInput({
  value,
  onSearch,
}: {
  value: string
  onSearch: (value: string) => void
}) {
  const t = useT(messages)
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
        aria-label={t.search}
        placeholder={t.search}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        className="pl-9"
      />
    </div>
  )
}
