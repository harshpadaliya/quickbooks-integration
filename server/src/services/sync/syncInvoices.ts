import Invoice from '../../models/Invoice.js'
import { fetchAllInvoices, fetchModifiedInvoices, mapInvoice } from '../quickbooks/invoices.js'
import type { SyncMode, SyncResult } from './syncCustomers.js'

export async function syncInvoices({ mode = 'full' }: { mode?: SyncMode } = {}): Promise<SyncResult> {
  let raw
  let since: Date | null = null

  if (mode === 'delta') {
    const newest = await Invoice.findOne().sort({ lastUpdated: -1 }).lean()
    if (!newest) {
      raw = await fetchAllInvoices()
    } else {
      since = newest.lastUpdated
      raw = await fetchModifiedInvoices(since)
    }
  } else {
    raw = await fetchAllInvoices()
  }

  let inserted = 0
  let updated = 0
  for (const entity of raw) {
    const doc = mapInvoice(entity)
    const result = await Invoice.updateOne(
      { invoiceId: doc.invoiceId },
      { $set: doc },
      { upsert: true },
    )
    if (result.upsertedCount) inserted += 1
    else if (result.modifiedCount) updated += 1
  }

  return { mode, since, total: raw.length, inserted, updated }
}
