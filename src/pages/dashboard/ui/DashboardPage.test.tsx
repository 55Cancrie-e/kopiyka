import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { useSettings } from '@/shared/preferences'
import { apiServer, seedForTest } from '@/test/api'
import { categories, makeTransaction } from '@/test/fixtures'
import { renderRoute } from '@/test/render'
import { DashboardPage } from './DashboardPage'

const busy = () => document.querySelector('[aria-busy="true"]')

describe('DashboardPage', () => {
  beforeEach(async () => {
    await seedForTest({ categories })
  })

  it('marks the shown month as out of date while the next one loads', async () => {
    const user = userEvent.setup()
    renderRoute('/', DashboardPage, '/?month=2026-11')
    await screen.findByText('No transactions in November 2026')

    let release = () => {}
    const held = new Promise<void>((resolve) => {
      release = resolve
    })
    // Returning nothing lets the request go on to the real API once `held` settles.
    apiServer.use(http.get('*/api/stats/month', () => held))
    await user.click(screen.getByRole('button', { name: 'Previous month' }))

    expect(screen.getByRole('heading', { name: 'October 2026' })).toBeInTheDocument()
    expect(busy()).not.toBeNull()
    // The numbers on screen are still November's, so they keep November's name.
    expect(screen.getByText('No transactions in November 2026')).toBeInTheDocument()

    release()
    await waitFor(() => expect(busy()).toBeNull())
  })
})

describe('DashboardPage in Ukrainian', () => {
  it('shows the month, balance, sentence and panels in Ukrainian', async () => {
    useSettings.getState().setLanguage('uk')
    await seedForTest({
      categories,
      transactions: [
        makeTransaction({
          type: 'income',
          categoryId: 'salary',
          amount: 50_000_00,
          date: '2026-11-01',
        }),
        makeTransaction({ categoryId: 'food', amount: 1_234_56, date: '2026-11-10' }),
      ],
    })
    renderRoute('/', DashboardPage, '/?month=2026-11')

    expect(await screen.findByRole('heading', { name: 'листопад 2026 р.' })).toBeInTheDocument()
    const balance = await screen.findByRole('region', { name: 'Баланс' })
    expect(balance).toHaveTextContent('Залишилось цього місяця')
    expect(balance.textContent?.replace(/[\u00a0\u202f]/g, ' ')).toContain('48 765,44 ₴')
    expect(balance).toHaveTextContent('Витрачено 2% від того, що надійшло.')
    expect(screen.getByRole('heading', { name: 'Куди пішли гроші' })).toBeInTheDocument()
    expect(
      screen.getByRole('figure', { name: 'Витрати за днями, листопад 2026 р.' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Останні шість місяців' })).toBeInTheDocument()
  })
})
