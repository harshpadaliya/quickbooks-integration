import mongoose, { Schema, type InferSchemaType } from 'mongoose'

const InvoiceSchema = new Schema(
  {
    invoiceId: { type: String, required: true, unique: true, index: true },
    customerId: { type: String, index: true },
    amount: { type: Number, default: 0 },
    status: { type: String, default: 'Open' },
    invoiceDate: { type: Date },
    lastUpdated: { type: Date, required: true, index: true },
  },
  { timestamps: true, collection: 'invoices' },
)

export type InvoiceDoc = InferSchemaType<typeof InvoiceSchema>
export default mongoose.model('Invoice', InvoiceSchema)
