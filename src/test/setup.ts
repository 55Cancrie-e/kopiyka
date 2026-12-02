import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'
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
  await startEmptyGuest()
})

afterEach(() => {
  apiServer.resetHandlers()
  // Listeners a test adds would otherwise outlive it, even when the test fails.
  apiServer.events.removeAllListeners()
  cleanup()
})
