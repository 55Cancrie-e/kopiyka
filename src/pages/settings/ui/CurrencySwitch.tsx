import { useT } from '@/shared/i18n'
import { CURRENCIES } from '@/shared/lib/money'
import { useSettings } from '@/shared/preferences'
import { SegmentedControl } from '@/shared/ui/SegmentedControl'
import { messages } from './messages'

/** Picks the currency amounts are shown in. Only the symbol and format change; nothing is converted. */
export function CurrencySwitch() {
  const t = useT(messages)
  const currency = useSettings((state) => state.currency)
  const setCurrency = useSettings((state) => state.setCurrency)
  return (
    <SegmentedControl
      name="currency"
      legend={t.currency}
      hideLegend
      value={currency}
      onChange={setCurrency}
      options={CURRENCIES.map((value) => ({ value, label: value }))}
    />
  )
}
