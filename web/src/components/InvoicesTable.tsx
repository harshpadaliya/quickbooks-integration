import { useMemo, useState } from 'react'
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import { ArrowUpDown } from 'lucide-react'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import type { Invoice } from '#/types/quickbooks'

// Pinned locale + timezone so SSR and client output match (avoids hydration mismatch).
const dateFmt = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })
const fullDateFmt = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
})
const moneyFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

function formatDate(v?: string, withTime = false) {
  if (!v) return '—'
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return '—'
  return (withTime ? fullDateFmt : dateFmt).format(d)
}

const columns: ColumnDef<Invoice>[] = [
  {
    accessorKey: 'invoiceId',
    header: ({ column }) => (
      <Button
        variant="ghost"
        size="sm"
        className="-ml-3"
        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
      >
        Invoice # <ArrowUpDown className="ml-1" />
      </Button>
    ),
  },
  {
    id: 'customer',
    header: 'Customer',
    accessorFn: (row) => row.customerName || row.customerId,
  },
  {
    accessorKey: 'amount',
    header: 'Amount',
    cell: ({ row }) => moneyFmt.format(row.original.amount),
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => (
      <Badge variant={row.original.status === 'Paid' ? 'success' : 'secondary'}>
        {row.original.status}
      </Badge>
    ),
  },
  {
    accessorKey: 'invoiceDate',
    header: 'Invoice Date',
    cell: ({ row }) => formatDate(row.original.invoiceDate),
  },
  {
    accessorKey: 'lastUpdated',
    header: 'Last Updated',
    cell: ({ row }) => formatDate(row.original.lastUpdated, true),
  },
]

export function InvoicesTable({
  data,
  page,
  pageSize,
  total,
  totalPages,
  isFetching,
  onPageChange,
}: {
  data: Invoice[]
  page: number
  pageSize: number
  total: number
  totalPages: number
  isFetching: boolean
  onPageChange: (page: number) => void
}) {
  const [sorting, setSorting] = useState<SortingState>([{ id: 'lastUpdated', desc: true }])

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    manualPagination: true,
    pageCount: totalPages,
  })

  const rangeStart = useMemo(() => (total === 0 ? 0 : (page - 1) * pageSize + 1), [page, pageSize, total])
  const rangeEnd = Math.min(page * pageSize, total)

  return (
    <div className="space-y-3">
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id}>
                {hg.headers.map((h) => (
                  <TableHead key={h.id}>
                    {h.isPlaceholder
                      ? null
                      : flexRender(h.column.columnDef.header, h.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((r) => (
                <TableRow key={r.id}>
                  {r.getVisibleCells().map((c) => (
                    <TableCell key={c.id}>
                      {flexRender(c.column.columnDef.cell, c.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  No invoices yet — click <strong>Full Sync Invoices</strong>.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {total === 0 ? '0 of 0' : `${rangeStart}–${rangeEnd} of ${total}`} • page {page} /{' '}
          {Math.max(1, totalPages)}
          {isFetching ? ' • loading…' : ''}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(Math.max(1, page - 1))}
            disabled={page <= 1 || isFetching}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages || isFetching}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}
