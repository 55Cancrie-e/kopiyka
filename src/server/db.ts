import { defaultCategories, generateDemoData } from './seed'
import { readFlag, simulateLatency, writeCollection, writeFlag } from './storage'
import type { Transaction } from '@/shared/api/types'

const INITIALIZED = 'initialized'

/** Fills storage with demo data the first time the app is opened. */
export function initDb(today = new Date()): void {
  if (readFlag(INITIALIZED)) return
  const { categories, transactions } = generateDemoData(today)
  writeCollection('categories', categories)
  writeCollection('transactions', transactions)
  writeFlag(INITIALIZED)
}

export async function resetData({ withDemo }: { withDemo: boolean }): Promise<void> {
  await simulateLatency()
  if (withDemo) {
    const { categories, transactions } = generateDemoData(new Date())
    writeCollection('categories', categories)
    writeCollection('transactions', transactions)
  } else {
    writeCollection('categories', defaultCategories())
    writeCollection<Transaction>('transactions', [])
  }
  writeFlag(INITIALIZED)
}
