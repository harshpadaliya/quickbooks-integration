import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { disconnect } from './api'
import { authKeys } from './queries'
import { customerKeys } from '#/api/customer/queries'
import { invoiceKeys } from '#/api/invoices/queries'

export function useDisconnect() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: disconnect,
    onSuccess: () => {
      toast.success('Disconnected from QuickBooks')
      qc.setQueryData(authKeys.status, { connected: false })
      qc.removeQueries({ queryKey: customerKeys.all })
      qc.removeQueries({ queryKey: invoiceKeys.all })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
