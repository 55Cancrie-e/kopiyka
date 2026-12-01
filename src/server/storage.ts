/**
 * A tiny fake backend on top of localStorage. Every call is async and has a
 * small delay, so the UI is written exactly as it would be against a real API.
 * Errors are thrown as `ApiError`, the same shape a real API client would produce.
 */
import { ApiError } from '@/shared/api/errors'

const PREFIX = 'kopiyka:v1:'
const LATENCY_MS = import.meta.env.MODE === 'test' ? 0 : 250

export function simulateLatency(ms = LATENCY_MS): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function readCollection<T>(name: string): T[] {
  try {
    const raw = localStorage.getItem(PREFIX + name)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as T[]) : []
  } catch {
    // Corrupted or hand-edited storage should not take the whole app down.
    return []
  }
}

export function writeCollection<T>(name: string, items: T[]): void {
  localStorage.setItem(PREFIX + name, JSON.stringify(items))
}

export function readFlag(name: string): boolean {
  return localStorage.getItem(PREFIX + name) === '1'
}

export function writeFlag(name: string): void {
  localStorage.setItem(PREFIX + name, '1')
}

function notFound(collection: string, id: string): ApiError {
  return new ApiError(404, 'not_found', `Could not find ${collection} item ${id}`)
}

export function createRepository<T extends { id: string }>(name: string) {
  return {
    async list(): Promise<T[]> {
      await simulateLatency()
      return readCollection<T>(name)
    },

    async create(item: T): Promise<T> {
      await simulateLatency()
      writeCollection(name, [...readCollection<T>(name), item])
      return item
    },

    async createMany(items: T[]): Promise<T[]> {
      await simulateLatency()
      writeCollection(name, [...readCollection<T>(name), ...items])
      return items
    },

    async update(id: string, patch: Partial<Omit<T, 'id'>>): Promise<T> {
      await simulateLatency()
      const items = readCollection<T>(name)
      const index = items.findIndex((item) => item.id === id)
      const current = items[index]
      if (!current) throw notFound(name, id)

      const updated = { ...current, ...patch }
      items[index] = updated
      writeCollection(name, items)
      return updated
    },

    async remove(id: string): Promise<void> {
      await simulateLatency()
      const items = readCollection<T>(name)
      if (!items.some((item) => item.id === id)) throw notFound(name, id)
      writeCollection(
        name,
        items.filter((item) => item.id !== id),
      )
    },
  }
}
