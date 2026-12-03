import type { ComponentProps } from 'react'
import { Input } from '../Input'
import { useLanguage } from '@/shared/i18n'
import { amountFormat, editAmount, groupAmount } from './editAmount'

type Props = Omit<ComponentProps<typeof Input>, 'value' | 'onChange' | 'type' | 'inputMode'> & {
  /** The amount as text, in either style. Read it with `parseAmount`. */
  value: string
  onChange: (value: string) => void
}

/**
 * A money field that groups thousands while you type: `1,000.50` in English, `1 000,50` in
 * Ukrainian. A typed comma or dot starts the decimals in both, so any phone keypad works.
 */
export function AmountInput({ value, onChange, ...props }: Props) {
  const format = amountFormat(useLanguage())
  const shown = groupAmount(value, format)
  return (
    <Input
      autoComplete="off"
      {...props}
      inputMode="decimal"
      value={shown}
      onChange={(event) => {
        const input = event.currentTarget
        const caret = input.selectionStart ?? input.value.length
        const next = editAmount(shown, input.value, caret, format)
        // Write the field before React does, so the caret stays where the person is typing.
        input.value = next.value
        input.setSelectionRange(next.caret, next.caret)
        onChange(next.value)
      }}
    />
  )
}
