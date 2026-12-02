import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { apiServer, seedForTest } from '@/test/api'
import { categories } from '@/test/fixtures'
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
