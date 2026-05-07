import { useState } from 'react'
import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { Loader2, LogOut, Plug } from 'lucide-react'
import { Button } from '#/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#/components/ui/card'
import { CustomersTable } from '#/components/CustomersTable'
import { InvoicesTable } from '#/components/InvoicesTable'
import { SyncButtonBar } from '#/components/SyncButtonBar'
import Header from '#/components/Header'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#/components/ui/tabs'
import { authStatusQuery, useAuthStatus } from '#/api/auth/queries'
import { customersQuery, useCustomers, DEFAULT_PAGE_SIZE } from '#/api/customer/queries'
import { invoicesQuery, useInvoices } from '#/api/invoices/queries'
import { useDisconnect } from '#/api/auth/mutations'

export const Route = createFileRoute('/')({
  beforeLoad: async ({ context }) => {
    const status = await context.queryClient.ensureQueryData(authStatusQuery)
    if (!status.connected) throw redirect({ to: '/login' })
  },
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(customersQuery({ page: 1, pageSize: DEFAULT_PAGE_SIZE })),
      context.queryClient.ensureQueryData(invoicesQuery({ page: 1, pageSize: DEFAULT_PAGE_SIZE })),
    ])
  },
  component: Dashboard,
})

function Dashboard() {
  const router = useRouter()
  const status = useAuthStatus()
  const [customerPage, setCustomerPage] = useState(1)
  const [invoicePage, setInvoicePage] = useState(1)
  const pageSize = DEFAULT_PAGE_SIZE
  const customers = useCustomers({ page: customerPage, pageSize })
  const invoices = useInvoices({ page: invoicePage, pageSize })
  const disconnectMut = useDisconnect()

  const handleDisconnect = () => {
    disconnectMut.mutate(undefined, {
      onSuccess: () => router.navigate({ to: '/login' }),
    })
  }

  const customerTotal = customers.data?.total ?? 0
  const invoiceTotal = invoices.data?.total ?? 0

  return (
    <>
      <Header />
      {disconnectMut.isPending && (
        <div
          role="alertdialog"
          aria-busy="true"
          aria-label="Disconnecting from QuickBooks"
          className="fixed inset-0 z-100 flex items-center justify-center bg-background/70 backdrop-blur-sm"
        >
          <div className="flex items-center gap-3 rounded-lg border bg-card px-5 py-3 text-sm font-medium shadow-lg">
            <Loader2 className="size-5 animate-spin" />
            Disconnecting from QuickBooks…
          </div>
        </div>
      )}
      <main
        aria-hidden={disconnectMut.isPending || undefined}
        className={
          'page-wrap px-4 pb-12 pt-10 space-y-8' +
          (disconnectMut.isPending ? ' pointer-events-none select-none' : '')
        }
      >
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle className="display-title text-3xl">QuickBooks Sync</CardTitle>
              <CardDescription className="mt-1 flex items-center gap-2">
                <Plug className="size-4" />
                Connected to company <code>{status.data?.companyId}</code>
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDisconnect}
              disabled={disconnectMut.isPending}
            >
              {disconnectMut.isPending ? (
                <Loader2 className="animate-spin" />
              ) : (
                <LogOut />
              )}
              {disconnectMut.isPending ? 'Disconnecting…' : 'Disconnect'}
            </Button>
          </CardHeader>
          <CardContent>
            <SyncButtonBar />
          </CardContent>
        </Card>

        <Tabs defaultValue="contacts">
          <TabsList>
            <TabsTrigger value="contacts">Contacts ({customerTotal})</TabsTrigger>
            <TabsTrigger value="invoices">Invoices ({invoiceTotal})</TabsTrigger>
          </TabsList>

          <TabsContent value="contacts">
            <Card>
              <CardHeader>
                <CardTitle>Contacts</CardTitle>
                <CardDescription>
                  Customers synced from QuickBooks ({customerTotal} stored).
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CustomersTable
                  data={customers.data?.items ?? []}
                  page={customerPage}
                  pageSize={pageSize}
                  total={customerTotal}
                  totalPages={customers.data?.totalPages ?? 1}
                  isFetching={customers.isFetching}
                  onPageChange={setCustomerPage}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="invoices">
            <Card>
              <CardHeader>
                <CardTitle>Invoices</CardTitle>
                <CardDescription>
                  Invoices synced from QuickBooks ({invoiceTotal} stored).
                </CardDescription>
              </CardHeader>
              <CardContent>
                <InvoicesTable
                  data={invoices.data?.items ?? []}
                  page={invoicePage}
                  pageSize={pageSize}
                  total={invoiceTotal}
                  totalPages={invoices.data?.totalPages ?? 1}
                  isFetching={invoices.isFetching}
                  onPageChange={setInvoicePage}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </>
  )
}
