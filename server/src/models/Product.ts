import { Schema, model, type InferSchemaType } from 'mongoose'

const productSchema = new Schema(
  {
    productId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    salePercent: { type: Number, default: 0, min: 0, max: 99 },
    discountLabel: { type: String, default: '', trim: true },
    image: { type: String, required: true },
    category: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    active: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
)

export type Product = InferSchemaType<typeof productSchema>

export const ProductModel = model('Product', productSchema)
