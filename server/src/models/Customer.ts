import mongoose, { Schema, type InferSchemaType } from 'mongoose'

const CustomerSchema = new Schema(
  {
    customerId: { type: String, required: true, unique: true, index: true },
    name: { type: String, default: '' },
    email: { type: String, default: '' },
    lastUpdated: { type: Date, required: true, index: true },
  },
  { timestamps: true, collection: 'customers' },
)

export type CustomerDoc = InferSchemaType<typeof CustomerSchema>
export default mongoose.model('Customer', CustomerSchema)
