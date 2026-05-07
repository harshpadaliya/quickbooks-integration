import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import { listCustomers, type ListParams } from './api'

export const customerKeys = {
  all: ['customers'] as const,
  list: (params: Required<ListParams>) =>
    ['customers', 'list', params.page, params.pageSize] as const,
}

export const DEFAULT_PAGE_SIZE = 10

export function customersQuery(params: ListParams = {}) {
  const page = params.page ?? 1
  const pageSize = params.pageSize ?? DEFAULT_PAGE_SIZE
  return queryOptions({
    queryKey: customerKeys.list({ page, pageSize }),
    queryFn: () => listCustomers({ page, pageSize }),
    placeholderData: keepPreviousData,
  })
}

export function useCustomers(params: ListParams = {}) {
  return useQuery(customersQuery(params))
}
