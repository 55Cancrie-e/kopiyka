import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { parseAmount } from '@/shared/lib/money'
import { useSettings } from '@/shared/preferences'
import { AmountInput } from './AmountInput'

function Field({ initial = '' }: { initial?: string }) {
  const [value, setValue] = useState(initial)
  return (
    <>
      <AmountInput aria-label="Amount" value={value} onChange={setValue} />
      <output>{parseAmount(value)}</output>
    </>
  )
}

const shown = () => (screen.getByLabelText('Amount') as HTMLInputElement).value.replaceAll(' ', ' ')

describe('AmountInput in Ukrainian', () => {
  it('shows what is typed in the Ukrainian style and keeps it readable as an amount', async () => {
    useSettings.getState().setLanguage('uk')
    render(<Field />)

    await userEvent.type(screen.getByLabelText('Amount'), '1234,5')

    expect(shown()).toBe('1 234,5')
    expect(screen.getByRole('status')).toHaveTextContent('123450')
  })

  it('shows an amount being edited in the Ukrainian style', () => {
    useSettings.getState().setLanguage('uk')
    render(<Field initial="1234.56" />)

    expect(shown()).toBe('1 234,56')
  })

  it('keeps the English style in English', async () => {
    render(<Field />)

    await userEvent.type(screen.getByLabelText('Amount'), '1234.5')

    expect(shown()).toBe('1,234.5')
  })
})
