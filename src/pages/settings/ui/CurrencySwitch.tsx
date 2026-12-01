import { CURRENCIES } from '@/shared/lib/money'
import { useSettings } from '@/shared/preferences'
import { SegmentedControl } from '@/shared/ui/SegmentedControl'

/** Picks the currency amounts are shown in. Only the symbol and format change; nothing is converted. */
export function CurrencySwitch() {
  const currency = useSettings((state) => state.currency)
  const setCurrency = useSettings((state) => state.setCurrency)
  return (
    <SegmentedControl
      name="currency"
      legend="Currency"
      hideLegend
      value={currency}
      onChange={setCurrency}
      options={CURRENCIES.map((value) => ({ value, label: value }))}
    />
  )
}
