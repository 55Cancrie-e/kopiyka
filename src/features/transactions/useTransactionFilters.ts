import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { filtersToParams, parseFilters, type TransactionFilters } from './filters'

/** Filters live in the URL, so a filtered view can be bookmarked or shared. */
export function useTransactionFilters() {
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => parseFilters(params), [params])

  const update = useCallback(
    (patch: Partial<TransactionFilters>) => {
      // Any change other than paging sends you back to the first page.
      const next = { ...filters, page: 1, ...patch }
      setParams(filtersToParams(next), { replace: true })
    },
    [filters, setParams],
  )

  const reset = useCallback(() => setParams({}, { replace: true }), [setParams])

  return { filters, update, reset }
}
