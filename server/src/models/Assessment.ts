import { Schema, model, type InferSchemaType } from 'mongoose'

const assessmentSchema = new Schema(
  {
    assessmentId: { type: String, required: true, unique: true },
    clientId: { type: String, required: true, index: true },
    reference: { type: String, index: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    dateOfBirth: { type: String, required: true },
    gender: { type: String, enum: ['male', 'female', 'other'], required: true },
    height_cm: { type: Number, required: true },
    weight_kg: { type: Number, required: true },
    calculated_bmi: { type: Number, required: true },
    calculated_age: { type: Number, required: true },
    systolicBp: { type: Number },
    diastolicBp: { type: Number },
    medicalConditions: { type: [String], default: [] },
    allergies: { type: [String], default: [] },
    aversions: { type: String, default: '' },
    preferredProteins: { type: [String], default: [] },
    completed: { type: Boolean, default: false },
  },
  { timestamps: true },
)

export type Assessment = InferSchemaType<typeof assessmentSchema>

export const AssessmentModel = model('Assessment', assessmentSchema)
