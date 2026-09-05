import { Schema, model, type InferSchemaType } from 'mongoose'

const categorySchema = new Schema(
  {
    categoryId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, unique: true, trim: true },
    active: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
)

export type Category = InferSchemaType<typeof categorySchema>

export const CategoryModel = model('Category', categorySchema)
