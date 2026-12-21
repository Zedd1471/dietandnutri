import { Schema, model, type InferSchemaType } from 'mongoose'

const planConfigSchema = new Schema(
  {
    planId: {
      type: String,
      enum: ['essential', 'plus', 'clinical'],
      required: true,
      unique: true,
      index: true,
    },
    name: { type: String, trim: true },
    price: { type: Number, required: true, min: 0 },
    discountPercent: { type: Number, default: 0, min: 0, max: 99 },
    discountLabel: { type: String, default: '', trim: true },
  },
  { timestamps: true },
)

export type PlanConfig = InferSchemaType<typeof planConfigSchema>

export const PlanConfigModel = model('PlanConfig', planConfigSchema)
