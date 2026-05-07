import { getQboClient } from './client.js'

const PAGE_SIZE = 1000
const MINOR_VERSION = 70

export interface QboInvoice {
  Id: string
  CustomerRef?: { value?: string }
  TotalAmt?: number
  Balance?: number
  TxnDate?: string
  MetaData?: { LastUpdatedTime?: string }
}

export interface MappedInvoice {
  invoiceId: string
  customerId: string
  amount: number
  status: 'Paid' | 'Open'
  invoiceDate?: Date
  lastUpdated: Date
}

function toQbTimestamp(d: Date | string | number): string {
  return new Date(d).toISOString()
}

async function paginate(
  buildQuery: (start: number, max: number) => string,
  ifModifiedSince?: Date | string,
): Promise<QboInvoice[]> {
  const qbo = await getQboClient()
  const all: QboInvoice[] = []
  let start = 1
  while (true) {
    const headers: Record<string, string> = {}
    if (ifModifiedSince) {
      headers['If-Modified-Since'] = new Date(ifModifiedSince).toUTCString()
    }
    const { data } = await qbo.axios.get('/query', {
      params: { query: buildQuery(start, PAGE_SIZE), minorversion: MINOR_VERSION },
      headers,
    })
    const batch: QboInvoice[] = data?.QueryResponse?.Invoice || []
    all.push(...batch)
    if (batch.length < PAGE_SIZE) break
    start += PAGE_SIZE
  }
  return all
}

export function fetchAllInvoices(): Promise<QboInvoice[]> {
  return paginate(
    (start, max) => `SELECT * FROM Invoice STARTPOSITION ${start} MAXRESULTS ${max}`,
  )
}

export function fetchModifiedInvoices(since: Date | string): Promise<QboInvoice[]> {
  const ts = toQbTimestamp(since)
  return paginate(
    (start, max) =>
      `SELECT * FROM Invoice WHERE Metadata.LastUpdatedTime > '${ts}' STARTPOSITION ${start} MAXRESULTS ${max}`,
    since,
  )
}

// Status is derived: a fully-paid invoice has zero balance.
export function mapInvoice(i: QboInvoice): MappedInvoice {
  const total = Number(i.TotalAmt) || 0
  const balance = Number(i.Balance) || 0
  return {
    invoiceId: i.Id,
    customerId: i.CustomerRef?.value || '',
    amount: total,
    status: total > 0 && balance === 0 ? 'Paid' : 'Open',
    invoiceDate: i.TxnDate ? new Date(i.TxnDate) : undefined,
    lastUpdated: i.MetaData?.LastUpdatedTime ? new Date(i.MetaData.LastUpdatedTime) : new Date(),
  }
}
