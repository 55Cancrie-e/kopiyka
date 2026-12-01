import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Money } from './Money'

describe('Money', () => {
  it('shows an expense with a minus sign in the expense colour', () => {
    render(<Money value={1250} tone="expense" />)
    const amount = screen.getByText(/12\.50/)
    expect(amount.textContent).toContain('-')
    expect(amount).toHaveClass('text-expense')
  })

  it('shows income with a plus sign in the income colour', () => {
    render(<Money value={1250} tone="income" />)
    const amount = screen.getByText(/12\.50/)
    expect(amount.textContent).toContain('+')
    expect(amount).toHaveClass('text-income')
  })

  it('shows a plain amount without a sign or colour by default', () => {
    render(<Money value={1250} />)
    const amount = screen.getByText(/12\.50/)
    expect(amount.textContent).not.toMatch(/[+-]/)
    expect(amount).not.toHaveClass('text-income')
    expect(amount).not.toHaveClass('text-expense')
  })
})
