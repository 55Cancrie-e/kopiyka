import { useSearchParams } from 'react-router'
import { currentMonth, isValidMonth } from '@/shared/lib/dates'

/**
 * The month the dashboard shows, kept in `?month=YYYY-MM` so it survives a reload and can be
 * shared. A missing, malformed or future month falls back to the current one, and the current
 * month is written as no parameter at all to keep the address clean.
 */
export function useDashboardMonth() {
  const [params, setParams] = useSearchParams()
  const thisMonth = currentMonth()
  const requested = params.get('month') ?? ''
  const month = isValidMonth(requested) && requested <= thisMonth ? requested : thisMonth

  const goTo = (target: string) =>
    setParams(target === thisMonth ? {} : { month: target }, { replace: true })

  return { month, isCurrentMonth: month === thisMonth, goTo }
}
