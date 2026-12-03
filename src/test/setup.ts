import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'
import { useSettings } from '@/shared/preferences'
import { apiServer, startEmptyGuest } from './api'

// jsdom does not implement the modal dialog API yet.
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
}

// Recharts' ResponsiveContainer relies on ResizeObserver.
if (!('ResizeObserver' in globalThis)) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

beforeAll(() => apiServer.listen({ onUnhandledFrame: 'error' }))
afterAll(() => apiServer.close())

beforeEach(async () => {
  localStorage.clear()
  // Tests read English text; a test that switches to Ukrainian must not leak into the next one.
  useSettings.getState().setLanguage('en')
  await startEmptyGuest()
})

afterEach(() => {
  apiServer.resetHandlers()
  // Listeners a test adds would otherwise outlive it, even when the test fails.
  apiServer.events.removeAllListeners()
  cleanup()
})
