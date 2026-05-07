import mongoose, { Schema, type InferSchemaType } from 'mongoose'

const QuickbooksTokenSchema = new Schema(
  {
    accessToken: { type: String, required: true },
    refreshToken: { type: String, required: true },
    companyId: { type: String, required: true, index: true },
    expiresAt: { type: Date, required: true },
    refreshTokenExpiresAt: { type: Date, required: true },
  },
  { timestamps: true, collection: 'quickbookstokens' },
)

export type QuickbooksTokenDoc = InferSchemaType<typeof QuickbooksTokenSchema>
export default mongoose.model('QuickbooksToken', QuickbooksTokenSchema)
