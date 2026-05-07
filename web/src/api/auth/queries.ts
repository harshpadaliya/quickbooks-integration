import { queryOptions, useQuery } from '@tanstack/react-query'
import { getAuthStatus } from './api'

export const authKeys = {
  status: ['auth', 'status'] as const,
}

export const authStatusQuery = queryOptions({
  queryKey: authKeys.status,
  queryFn: getAuthStatus,
  staleTime: 30 * 1000,
})

export function useAuthStatus() {
  return useQuery(authStatusQuery)
}
