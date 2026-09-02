import { Schema, model, type InferSchemaType } from 'mongoose'

const transactionSchema = new Schema(
  {
    transactionId: { type: String, required: true, unique: true },
    reference: { type: String, required: true, unique: true, index: true },
    clientId: { type: String, required: true, index: true },
    planTier: { type: String, default: 'essential' },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'NGN' },
    status: {
      type: String,
      enum: ['pending', 'success', 'failed'],
      default: 'pending',
      index: true,
    },
    paidAt: { type: Date },
    channel: { type: String },
  },
  { timestamps: true },
)

export type Transaction = InferSchemaType<typeof transactionSchema>

export const TransactionModel = model('Transaction', transactionSchema)
