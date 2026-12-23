import { z } from 'zod'
import { OTHER } from '../constants'

const phone = z
  .string()
  .regex(/^\+?[0-9\s-]{7,16}$/, 'Enter a valid phone number')
  .optional()
  .or(z.literal(''))

function isValidAgeDob(dob: string): boolean {
  const birth = new Date(dob)
  if (Number.isNaN(birth.getTime())) return false
  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()
  const m = today.getMonth() - birth.getMonth()
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--
  return age >= 1 && age <= 120
}

export const clientSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required'),
  email: z.string().trim().email('Enter a valid email address'),
  phone,
  dateOfBirth: z
    .string()
    .trim()
    .min(1, 'Date of birth is required')
    .refine(isValidAgeDob, 'Enter a valid date of birth (age must be between 1 and 120)'),
})

export const anthropometricsSchema = z.object({
  gender: z.enum(['male', 'female', 'other'], { message: 'Select a gender' }),
  height_cm: z
    .number({ message: 'Height is required' })
    .min(90, 'Height must be at least 90cm')
    .max(250, 'Height must be at most 250cm'),
  weight_kg: z
    .number({ message: 'Weight is required' })
    .min(30, 'Weight must be at least 30kg')
    .max(300, 'Weight must be at most 300kg'),
})

export const medicalSchema = z.object({
  medicalConditions: z.array(z.string()),
  otherCondition: z.string().max(200).optional().or(z.literal('')),
  systolicBp: z.number().int().min(70).max(260).optional().nullable(),
  diastolicBp: z.number().int().min(40).max(160).optional().nullable(),
})

export const dietarySchema = z.object({
  allergies: z.array(z.string()),
  otherAllergy: z.string().max(200).optional().or(z.literal('')),
  aversions: z.string().max(500).optional().or(z.literal('')),
  preferredProteins: z.array(z.string()),
  otherProtein: z.string().max(200).optional().or(z.literal('')),
})

export const assessmentSchema = clientSchema
  .merge(anthropometricsSchema)
  .merge(medicalSchema)
  .merge(dietarySchema)
  .refine((data) => !(data.systolicBp && data.diastolicBp) || data.systolicBp >= data.diastolicBp, {
    path: ['systolicBp'],
    message: 'Systolic must be greater than or equal to diastolic',
  })
  .refine((data) => !data.medicalConditions.includes(OTHER) || Boolean(data.otherCondition?.trim()), {
    path: ['otherCondition'],
    message: 'Please specify the condition',
  })
  .refine((data) => !data.allergies.includes(OTHER) || Boolean(data.otherAllergy?.trim()), {
    path: ['otherAllergy'],
    message: 'Please specify the allergy',
  })
  .refine(
    (data) => !data.preferredProteins.includes(OTHER) || Boolean(data.otherProtein?.trim()),
    { path: ['otherProtein'], message: 'Please specify the protein' },
  )

export type ClientInput = z.infer<typeof clientSchema>
export type AnthropometricsInput = z.infer<typeof anthropometricsSchema>
export type MedicalInput = z.infer<typeof medicalSchema>
export type DietaryInput = z.infer<typeof dietarySchema>
export type AssessmentInput = z.infer<typeof assessmentSchema>
