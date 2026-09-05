import { Schema, model, type InferSchemaType } from 'mongoose'

const orderItemSchema = new Schema(
  {
    productId: { type: String, required: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true },
    salePrice: { type: Number, required: true },
  },
  { _id: false },
)

const orderSchema = new Schema(
  {
    orderId: { type: String, required: true, unique: true, index: true },
    items: { type: [orderItemSchema], required: true },
    total: { type: Number, required: true },
    customerEmail: { type: String, required: true, lowercase: true, trim: true },
    customerName: { type: String, required: true, trim: true },
    customerPhone: { type: String, trim: true, default: '' },
    customerAddress: { type: String, required: true, trim: true },
    paymentReference: { type: String, index: true },
    status: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'fulfilled'],
      default: 'pending',
      index: true,
    },
    channel: { type: String },
    // Pending orders self-destruct 12h after creation (see route). The
    // partial index exempts non-pending orders, so paid ones live forever.
    expiresAt: { type: Date },
  },
  { timestamps: true },
)

orderSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0, partialFilterExpression: { status: 'pending' } },
)

export type Order = InferSchemaType<typeof orderSchema>

export const OrderModel = model('Order', orderSchema)
