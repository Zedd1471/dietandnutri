import { Schema, model, type InferSchemaType } from 'mongoose'

const clinicianSchema = new Schema(
  {
    name: { type: String, default: 'Clinician' },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    totpSecret: { type: String, default: null },
    pendingTotpSecret: { type: String, default: null },
    role: { type: String, default: 'dietitian' },
  },
  { timestamps: true },
)

export type Clinician = InferSchemaType<typeof clinicianSchema>

export const ClinicianModel = model('Clinician', clinicianSchema)
