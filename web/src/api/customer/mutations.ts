import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { SyncResult } from '#/types/quickbooks'
import { syncCustomersDelta, syncCustomersFull } from './api'
import { customerKeys } from './queries'

function summarize(label: string, r: SyncResult) {
  return `${label}: ${r.total} customers processed (${r.inserted} new, ${r.updated} updated)`
}

export function useSyncCustomersFull() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: syncCustomersFull,
    onSuccess: (r) => {
      toast.success(summarize('Full customer sync', r))
      qc.invalidateQueries({ queryKey: customerKeys.all })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useSyncCustomersDelta() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: syncCustomersDelta,
    onSuccess: (r) => {
      toast.success(summarize('Delta customer sync', r))
      qc.invalidateQueries({ queryKey: customerKeys.all })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
