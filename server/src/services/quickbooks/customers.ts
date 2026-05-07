import { getQboClient } from './client.js'

const PAGE_SIZE = 1000
const MINOR_VERSION = 70

export interface QboCustomer {
  Id: string
  DisplayName?: string
  CompanyName?: string
  FullyQualifiedName?: string
  PrimaryEmailAddr?: { Address?: string }
  MetaData?: { LastUpdatedTime?: string }
}

export interface MappedCustomer {
  customerId: string
  name: string
  email: string
  lastUpdated: Date
}

function toQbTimestamp(d: Date | string | number): string {
  return new Date(d).toISOString()
}

async function paginate(
  buildQuery: (start: number, max: number) => string,
  ifModifiedSince?: Date | string,
): Promise<QboCustomer[]> {
  const qbo = await getQboClient()
  const all: QboCustomer[] = []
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
    const batch: QboCustomer[] = data?.QueryResponse?.Customer || []
    all.push(...batch)
    if (batch.length < PAGE_SIZE) break
    start += PAGE_SIZE
  }
  return all
}

export function fetchAllCustomers(): Promise<QboCustomer[]> {
  return paginate(
    (start, max) => `SELECT * FROM Customer STARTPOSITION ${start} MAXRESULTS ${max}`,
  )
}

export function fetchModifiedCustomers(since: Date | string): Promise<QboCustomer[]> {
  const ts = toQbTimestamp(since)
  // Belt-and-braces: WHERE clause for reliable filtering AND If-Modified-Since header per spec.
  return paginate(
    (start, max) =>
      `SELECT * FROM Customer WHERE Metadata.LastUpdatedTime > '${ts}' STARTPOSITION ${start} MAXRESULTS ${max}`,
    since,
  )
}

export function mapCustomer(c: QboCustomer): MappedCustomer {
  return {
    customerId: c.Id,
    name: c.DisplayName || c.CompanyName || c.FullyQualifiedName || '',
    email: c.PrimaryEmailAddr?.Address || '',
    lastUpdated: c.MetaData?.LastUpdatedTime ? new Date(c.MetaData.LastUpdatedTime) : new Date(),
  }
}
