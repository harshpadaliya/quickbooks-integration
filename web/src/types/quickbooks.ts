export interface AuthStatus {
  connected: boolean
  companyId?: string
  expiresAt?: string
}

export interface Customer {
  _id: string
  customerId: string
  name: string
  email: string
  lastUpdated: string
}

export interface Invoice {
  _id: string
  invoiceId: string
  customerId: string
  customerName?: string | null
  amount: number
  status: 'Paid' | 'Open' | string
  invoiceDate?: string
  lastUpdated: string
}

export interface SyncResult {
  mode: 'full' | 'delta'
  since: string | null
  total: number
  inserted: number
  updated: number
}

export interface ListResponse<T> {
  items: T[]
  count: number
  page: number
  pageSize: number
  total: number
  totalPages: number
}
