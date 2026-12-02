import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '@/test/render'
import { SettingsPage } from './SettingsPage'

describe('SettingsPage', () => {
  it('says data lives on the server', () => {
    renderRoute('/settings', SettingsPage)

    expect(
      screen.getByText(
        'Your data is stored on the server and tied to this browser. Export a CSV from Transactions if you want a copy.',
      ),
    ).toBeInTheDocument()
  })
})
