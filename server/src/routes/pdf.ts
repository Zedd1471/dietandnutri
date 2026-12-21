import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { ClientModel } from '../models/Client.js'
import { AssessmentModel } from '../models/Assessment.js'
import { PlanModel } from '../models/Plan.js'
import { buildPdf, storePdf, derivePlanPurpose, type PdfInput } from '../services/pdf.js'
import { requireAuth } from '../middleware/auth.js'
import { env, hasMongo } from '../config/env.js'
import { DAY_KEYS, MEAL_TYPES, STATIC_CLINICAL_DIRECTIVES } from '../lib/constants.js'

const scheduleSchema = z.object({
  monday: z.object({ breakfast: z.string(), lunch: z.string(), dinner: z.string(), snack: z.string(), fruit: z.string(), tea: z.string() }),
  tuesday: z.object({ breakfast: z.string(), lunch: z.string(), dinner: z.string(), snack: z.string(), fruit: z.string(), tea: z.string() }),
  wednesday: z.object({ breakfast: z.string(), lunch: z.string(), dinner: z.string(), snack: z.string(), fruit: z.string(), tea: z.string() }),
  thursday: z.object({ breakfast: z.string(), lunch: z.string(), dinner: z.string(), snack: z.string(), fruit: z.string(), tea: z.string() }),
  friday: z.object({ breakfast: z.string(), lunch: z.string(), dinner: z.string(), snack: z.string(), fruit: z.string(), tea: z.string() }),
  saturday: z.object({ breakfast: z.string(), lunch: z.string(), dinner: z.string(), snack: z.string(), fruit: z.string(), tea: z.string() }),
  sunday: z.object({ breakfast: z.string(), lunch: z.string(), dinner: z.string(), snack: z.string(), fruit: z.string(), tea: z.string() }),
})

const featureToggleSchema = z.record(z.string(), z.unknown())

const calorieInfoSchema = z.object({
  bmr: z.number().optional(),
  tdee: z.number().optional(),
  recommendation: z.string().optional(),
})

const generateSchema = z.object({
  clientId: z.string().min(1),
  schedule: scheduleSchema,
  constraints: z.array(z.string()).default([]),
  features: featureToggleSchema.optional(),
  calories: calorieInfoSchema.optional(),
  // Explicit per-plan directive selection. Absent (older clients) → all presets.
  directives: z.array(z.string()).optional(),
})

const dayPreviewSchema = z
  .object({
    breakfast: z.string().default(''),
    lunch: z.string().default(''),
    dinner: z.string().default(''),
    snack: z.string().default(''),
    fruit: z.string().default(''),
    tea: z.string().default(''),
  })
  .default({ breakfast: '', lunch: '', dinner: '', snack: '', fruit: '', tea: '' })

const previewScheduleSchema = z.object({
  monday: dayPreviewSchema,
  tuesday: dayPreviewSchema,
  wednesday: dayPreviewSchema,
  thursday: dayPreviewSchema,
  friday: dayPreviewSchema,
  saturday: dayPreviewSchema,
  sunday: dayPreviewSchema,
})

const previewSchema = z.object({
  clientId: z.string().min(1),
  schedule: previewScheduleSchema,
  constraints: z.array(z.string()).default([]),
  features: featureToggleSchema.optional(),
  calories: calorieInfoSchema.optional(),
  directives: z.array(z.string()).optional(),
})

function resolveAge(calculatedAge?: number | null, dateOfBirth?: string | null): number {
  if (typeof calculatedAge === 'number' && calculatedAge > 0) return calculatedAge
  if (!dateOfBirth) return 0
  const birth = new Date(dateOfBirth)
  if (Number.isNaN(birth.getTime())) return 0
  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()
  const m = today.getMonth() - birth.getMonth()
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--
  return age > 0 && age <= 130 ? age : 0
}

export const pdfRouter = Router()

pdfRouter.post('/preview-pdf', requireAuth, async (req, res, next) => {
  try {
    if (!hasMongo) {
      res.status(503).json({ error: 'Database not configured (MONGODB_URI).' })
      return
    }
    const parsed = previewSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message })
      return
    }
    const { clientId, schedule, constraints, features, calories } = parsed.data

    const client = await ClientModel.findOne({ clientId }).lean()
    const assessment = await AssessmentModel.findOne({ clientId }).lean()
    if (!client || !assessment) {
      res.status(404).json({ error: 'Client or assessment not found' })
      return
    }

    const input: PdfInput = {
      planId: `preview-${randomUUID().slice(0, 8)}`,
      client: {
        fullName: client.fullName,
        email: client.email,
        calculated_bmi: assessment.calculated_bmi,
        calculated_age: resolveAge(assessment.calculated_age, assessment.dateOfBirth),
      },
      assessment: {
        medicalConditions: assessment.medicalConditions ?? [],
        allergies: assessment.allergies ?? [],
        preferredProteins: assessment.preferredProteins ?? [],
      },
      schedule,
      constraints,
      directives: parsed.data.directives ?? [...STATIC_CLINICAL_DIRECTIVES],
      features: features as Record<string, unknown> | undefined,
      calories: calories as { bmr?: number; tdee?: number; recommendation?: string } | undefined,
      planPurpose: derivePlanPurpose(assessment.medicalConditions ?? []),
      isPreview: true,
    }

    const pdf = await buildPdf(input)
    res.json({ pdf: pdf.toString('base64') })
  } catch (err) {
    next(err)
  }
})

pdfRouter.post('/generate-pdf', requireAuth, async (req, res, next) => {
  try {
    if (!hasMongo) {
      res.status(503).json({ error: 'Database not configured (MONGODB_URI).' })
      return
    }
    const parsed = generateSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message })
      return
    }
    const { clientId, schedule, constraints, features, calories } = parsed.data

    const missing = DAY_KEYS.flatMap((day) =>
      MEAL_TYPES.filter((meal) => !schedule[day][meal]).map(
        (meal) => `${day} ${meal}`,
      ),
    )
    if (missing.length > 0) {
      res.status(400).json({ error: `Assign meals to: ${missing.join(', ')}` })
      return
    }

    const client = await ClientModel.findOne({ clientId }).lean()
    const assessment = await AssessmentModel.findOne({ clientId }).lean()
    if (!client || !assessment) {
      res.status(404).json({ error: 'Client or assessment not found' })
      return
    }

    const input: PdfInput = {
      planId: `p-${randomUUID().slice(0, 12)}`,
      client: {
        fullName: client.fullName,
        email: client.email,
        calculated_bmi: assessment.calculated_bmi,
        calculated_age: resolveAge(assessment.calculated_age, assessment.dateOfBirth),
      },
      assessment: {
        medicalConditions: assessment.medicalConditions ?? [],
        allergies: assessment.allergies ?? [],
        preferredProteins: assessment.preferredProteins ?? [],
      },
      schedule,
      constraints,
      directives: parsed.data.directives ?? [...STATIC_CLINICAL_DIRECTIVES],
      features: features as Record<string, unknown> | undefined,
      calories: calories as { bmr?: number; tdee?: number; recommendation?: string } | undefined,
      planPurpose: derivePlanPurpose(assessment.medicalConditions ?? []),
    }

    // Production path: proxy to the deployed Lambda if configured.
    if (env.lambdaUrl) {
      const response = await fetch(env.lambdaUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      })
      const data = (await response.json()) as { pdfUrl?: string; error?: string }
      if (!response.ok) throw new Error(data.error ?? 'Lambda generation failed')
      await savePlan(clientId, input.planId, assessment.assessmentId, schedule, data.pdfUrl ?? '')
      res.json({ pdfUrl: data.pdfUrl ?? '' })
      return
    }

    const pdf = await buildPdf(input)
    const key = `${env.aws.s3Prefix}/${input.planId}.pdf`
    const { pdfUrl } = await storePdf(pdf, key, client.email, client.fullName)
    await savePlan(clientId, input.planId, assessment.assessmentId, schedule, pdfUrl, features, calories)

    if (pdfUrl) {
      res.json({ pdfUrl })
      return
    }
    // Sandbox fallback: hand the PDF back as base64 for a client-side download.
    res.json({ pdf: pdf.toString('base64'), pdfUrl: '' })
  } catch (err) {
    next(err)
  }
})

async function savePlan(
  clientId: string,
  planId: string,
  assessmentId: string,
  schedule: Record<string, Record<string, string>>,
  pdfUrl: string,
  features?: Record<string, unknown>,
  calories?: { bmr?: number; tdee?: number; recommendation?: string },
) {
  const updateFields: Record<string, unknown> = { planId, assessmentId, schedule, pdfUrl }
  if (features) updateFields.features = features
  if (calories) updateFields.calories = calories

  await PlanModel.findOneAndUpdate(
    { clientId },
    { $set: updateFields },
    { upsert: true },
  )
}
