import type { ComponentProps } from 'react'
import { Input } from '../Input'
import { editAmount, groupAmount } from './editAmount'

type Props = Omit<ComponentProps<typeof Input>, 'value' | 'onChange' | 'type' | 'inputMode'> & {
  /** The amount as text, with or without thousands commas. Read it with `parseAmount`. */
  value: string
  onChange: (value: string) => void
}

/**
 * A money field that adds thousands commas while you type (`1,000.50`). A comma typed on a
 * keypad without a dot, like the Ukrainian iPhone one, becomes the decimal point.
 */
export function AmountInput({ value, onChange, ...props }: Props) {
  const shown = groupAmount(value)
  return (
    <Input
      autoComplete="off"
      {...props}
      inputMode="decimal"
      value={shown}
      onChange={(event) => {
        const input = event.currentTarget
        const next = editAmount(shown, input.value, input.selectionStart ?? input.value.length)
        // Write the field before React does, so the caret stays where the person is typing.
        input.value = next.value
        input.setSelectionRange(next.caret, next.caret)
        onChange(next.value)
      }}
    />
  )
}
