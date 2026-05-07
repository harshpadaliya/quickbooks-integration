import type { AuthStatus } from '#/types/quickbooks'
import { apiFetch } from '#/api/client'

export function getAuthStatus() {
  return apiFetch<AuthStatus>('/api/auth/status')
}

export function disconnect() {
  return apiFetch<{ connected: false }>('/api/auth/disconnect', { method: 'POST' })
}
