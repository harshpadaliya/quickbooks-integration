import type { Invoice, ListResponse, SyncResult } from '#/types/quickbooks'
import { apiFetch } from '#/api/client'

export interface ListParams {
  page?: number
  pageSize?: number
}

export function listInvoices(params: ListParams = {}) {
  const qs = new URLSearchParams()
  if (params.page) qs.set('page', String(params.page))
  if (params.pageSize) qs.set('pageSize', String(params.pageSize))
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return apiFetch<ListResponse<Invoice>>(`/api/invoices${suffix}`)
}

export function syncInvoicesFull() {
  return apiFetch<SyncResult>('/api/invoices/sync', { method: 'POST' })
}

export function syncInvoicesDelta() {
  return apiFetch<SyncResult>('/api/invoices/sync/delta', { method: 'POST' })
}
