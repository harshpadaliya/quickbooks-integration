import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { SyncResult } from '#/types/quickbooks'
import { syncInvoicesDelta, syncInvoicesFull } from './api'
import { invoiceKeys } from './queries'

function summarize(label: string, r: SyncResult) {
  return `${label}: ${r.total} invoices processed (${r.inserted} new, ${r.updated} updated)`
}

export function useSyncInvoicesFull() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: syncInvoicesFull,
    onSuccess: (r) => {
      toast.success(summarize('Full invoice sync', r))
      qc.invalidateQueries({ queryKey: invoiceKeys.all })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useSyncInvoicesDelta() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: syncInvoicesDelta,
    onSuccess: (r) => {
      toast.success(summarize('Delta invoice sync', r))
      qc.invalidateQueries({ queryKey: invoiceKeys.all })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
