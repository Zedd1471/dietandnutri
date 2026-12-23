import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { AssessmentModel } from '../models/Assessment.js'
import { ClientModel } from '../models/Client.js'
import { TransactionModel } from '../models/Transaction.js'
import { notifyClinician, planPurchaseEmail } from '../services/notify.js'
import { hasMongo } from '../config/env.js'

const assessmentSchema = z.object({
  clientId: z.string().min(1),
  reference: z.string().optional(),
  fullName: z.string().trim().min(2, 'Full name is required'),
  email: z.string().trim().email('A valid email address is required'),
  phone: z.string().optional(),
  dateOfBirth: z.string().trim().min(1, 'Date of birth is required'),
  gender: z.enum(['male', 'female', 'other']).optional(),
  height_cm: z.number().min(1),
  weight_kg: z.number().min(1),
  calculated_bmi: z.number().optional(),
  calculated_age: z.number().int().min(1).max(120).optional(),
  systolicBp: z.number().nullable().optional(),
  diastolicBp: z.number().nullable().optional(),
  medicalConditions: z.array(z.string()).default([]),
  allergies: z.array(z.string()).default([]),
  aversions: z.string().optional(),
  preferredProteins: z.array(z.string()).default([]),
  completed: z.boolean().default(true),
})

function computeAgeFromDob(dateOfBirth?: string): number | null {
  if (!dateOfBirth) return null
  const birth = new Date(dateOfBirth)
  if (Number.isNaN(birth.getTime())) return null
  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()
  const m = today.getMonth() - birth.getMonth()
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--
  return age >= 0 && age <= 130 ? age : null
}

export const assessmentsRouter = Router()

assessmentsRouter.post('/', async (req, res, next) => {
  try {
    if (!hasMongo) {
      res.status(503).json({ error: 'Database not configured (MONGODB_URI).' })
      return
    }
    const parsed = assessmentSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message })
      return
    }
    const data = parsed.data

    const paid = await TransactionModel.exists({
      clientId: data.clientId,
      status: 'success',
    })
    if (!paid) {
      res.status(402).json({ error: 'Payment must be confirmed before assessment is accepted.' })
      return
    }

    const bmi =
      data.calculated_bmi ??
      Math.round((data.weight_kg / Math.pow(data.height_cm / 100, 2)) * 10) / 10
    const calculatedAge = computeAgeFromDob(data.dateOfBirth) ?? data.calculated_age ?? null
    if (calculatedAge === null || calculatedAge < 1 || calculatedAge > 120) {
      res.status(400).json({ error: 'A valid date of birth (age between 1 and 120) is required.' })
      return
    }

    const assessmentId = `a-${randomUUID().slice(0, 12)}`
    const prior = await AssessmentModel.exists({ clientId: data.clientId })
    await AssessmentModel.updateOne(
      { clientId: data.clientId },
      {
        $set: {
          assessmentId,
          clientId: data.clientId,
          reference: data.reference ?? '',
          fullName: data.fullName,
          email: data.email.toLowerCase(),
          phone: data.phone ?? '',
          dateOfBirth: data.dateOfBirth ?? '',
          gender: data.gender ?? 'other',
          height_cm: data.height_cm,
          weight_kg: data.weight_kg,
          calculated_bmi: bmi,
          calculated_age: calculatedAge,
          systolicBp: data.systolicBp ?? null,
          diastolicBp: data.diastolicBp ?? null,
          medicalConditions: data.medicalConditions,
          allergies: data.allergies,
          aversions: data.aversions ?? '',
          preferredProteins: data.preferredProteins,
          completed: data.completed,
        },
      },
      { upsert: true },
    )

    await ClientModel.updateOne(
      { clientId: data.clientId },
      {
        $set: {
          fullName: data.fullName,
          email: data.email.toLowerCase(),
          phone: data.phone ?? '',
        },
      },
    )

    // Notify once, on first submission — this is the first moment we hold the
    // customer's real name, email, and phone number.
    if (!prior) {
      const transaction = await TransactionModel.findOne({
        clientId: data.clientId,
        status: 'success',
      }).lean()
      const { subject, html } = planPurchaseEmail({
        customerName: data.fullName,
        customerEmail: data.email.toLowerCase(),
        customerPhone: data.phone ?? '',
        plan: transaction?.planTier ?? 'plan',
        amount: transaction?.amount ?? 0,
        reference: data.reference ?? transaction?.reference ?? '',
      })
      await notifyClinician(subject, html)
    }

    res.json({ assessmentId, clientId: data.clientId, calculated_bmi: bmi })
  } catch (err) {
    next(err)
  }
})
