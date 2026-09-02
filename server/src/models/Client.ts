import { Schema, model, type InferSchemaType } from 'mongoose'

const clientSchema = new Schema(
  {
    clientId: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    planTier: { type: String, default: 'essential' },
    paystackReference: { type: String, index: true },
  },
  { timestamps: true },
)

export type Client = InferSchemaType<typeof clientSchema>

export const ClientModel = model('Client', clientSchema)
