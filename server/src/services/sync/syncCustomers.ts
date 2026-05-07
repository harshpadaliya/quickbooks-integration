import Customer from '../../models/Customer.js'
import { fetchAllCustomers, fetchModifiedCustomers, mapCustomer } from '../quickbooks/customers.js'

export type SyncMode = 'full' | 'delta'

export interface SyncResult {
  mode: SyncMode
  since: Date | null
  total: number
  inserted: number
  updated: number
}

export async function syncCustomers({ mode = 'full' }: { mode?: SyncMode } = {}): Promise<SyncResult> {
  let raw
  let since: Date | null = null

  if (mode === 'delta') {
    const newest = await Customer.findOne().sort({ lastUpdated: -1 }).lean()
    if (!newest) {
      // First-time delta has no baseline -> behaves like a full sync.
      raw = await fetchAllCustomers()
    } else {
      since = newest.lastUpdated
      raw = await fetchModifiedCustomers(since)
    }
  } else {
    raw = await fetchAllCustomers()
  }

  let inserted = 0
  let updated = 0
  for (const entity of raw) {
    const doc = mapCustomer(entity)
    const result = await Customer.updateOne(
      { customerId: doc.customerId },
      { $set: doc },
      { upsert: true },
    )
    if (result.upsertedCount) inserted += 1
    else if (result.modifiedCount) updated += 1
  }

  return { mode, since, total: raw.length, inserted, updated }
}
