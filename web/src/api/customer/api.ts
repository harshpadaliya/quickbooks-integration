import type { Customer, ListResponse, SyncResult } from '#/types/quickbooks'
import { apiFetch } from '#/api/client'

export interface ListParams {
  page?: number
  pageSize?: number
}

export function listCustomers(params: ListParams = {}) {
  const qs = new URLSearchParams()
  if (params.page) qs.set('page', String(params.page))
  if (params.pageSize) qs.set('pageSize', String(params.pageSize))
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return apiFetch<ListResponse<Customer>>(`/api/customers${suffix}`)
}

export function syncCustomersFull() {
  return apiFetch<SyncResult>('/api/customers/sync', { method: 'POST' })
}

export function syncCustomersDelta() {
  return apiFetch<SyncResult>('/api/customers/sync/delta', { method: 'POST' })
}
