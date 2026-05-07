import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import { listInvoices, type ListParams } from './api'

export const invoiceKeys = {
  all: ['invoices'] as const,
  list: (params: Required<ListParams>) =>
    ['invoices', 'list', params.page, params.pageSize] as const,
}

export const DEFAULT_PAGE_SIZE = 10

export function invoicesQuery(params: ListParams = {}) {
  const page = params.page ?? 1
  const pageSize = params.pageSize ?? DEFAULT_PAGE_SIZE
  return queryOptions({
    queryKey: invoiceKeys.list({ page, pageSize }),
    queryFn: () => listInvoices({ page, pageSize }),
    placeholderData: keepPreviousData,
  })
}

export function useInvoices(params: ListParams = {}) {
  return useQuery(invoicesQuery(params))
}
