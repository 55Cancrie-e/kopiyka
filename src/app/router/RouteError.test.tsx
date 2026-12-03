import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { useSettings } from '@/shared/preferences'
import { RouteError } from './RouteError'

function Broken(): never {
  throw new Error('Failed to fetch dynamically imported module')
}

describe('RouteError', () => {
  it('keeps the browser’s English crash message out of the Ukrainian page', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    useSettings.getState().setLanguage('uk')
    const router = createMemoryRouter([{ path: '/', Component: Broken, ErrorBoundary: RouteError }])
    render(<RouterProvider router={router} />)

    expect(
      await screen.findByRole('heading', { name: 'На цій сторінці щось зламалося' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('alert')).not.toHaveTextContent('Failed to fetch')
  })
})
