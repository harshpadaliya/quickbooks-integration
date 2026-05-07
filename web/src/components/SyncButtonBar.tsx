import { Loader2, RefreshCw, Users, FileText, Receipt } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { useSyncCustomersDelta, useSyncCustomersFull } from '#/api/customer/mutations'
import { useSyncInvoicesDelta, useSyncInvoicesFull } from '#/api/invoices/mutations'

export function SyncButtonBar() {
  const fullCustomers = useSyncCustomersFull()
  const deltaCustomers = useSyncCustomersDelta()
  const fullInvoices = useSyncInvoicesFull()
  const deltaInvoices = useSyncInvoicesDelta()

  const Icon = ({ pending, fallback }: { pending: boolean; fallback: React.ReactNode }) =>
    pending ? <Loader2 className="animate-spin" /> : <>{fallback}</>

  return (
    <div className="flex flex-wrap gap-3">
      <Button onClick={() => fullCustomers.mutate()} disabled={fullCustomers.isPending}>
        <Icon pending={fullCustomers.isPending} fallback={<Users />} />
        Fetch QuickBooks Contacts
      </Button>
      <Button onClick={() => fullInvoices.mutate()} disabled={fullInvoices.isPending}>
        <Icon pending={fullInvoices.isPending} fallback={<FileText />} />
        Full Sync Invoices
      </Button>
      <Button
        variant="outline"
        onClick={() => deltaCustomers.mutate()}
        disabled={deltaCustomers.isPending}
      >
        <Icon pending={deltaCustomers.isPending} fallback={<RefreshCw />} />
        Delta Sync Customers
      </Button>
      <Button
        variant="outline"
        onClick={() => deltaInvoices.mutate()}
        disabled={deltaInvoices.isPending}
      >
        <Icon pending={deltaInvoices.isPending} fallback={<Receipt />} />
        Delta Sync Invoices
      </Button>
    </div>
  )
}
