import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { ClientModel } from '../models/Client.js'
import { TransactionModel } from '../models/Transaction.js'
import { AssessmentModel } from '../models/Assessment.js'
import { PlanModel } from '../models/Plan.js'
import { requireAuth } from '../middleware/auth.js'
import { hasMongo } from '../config/env.js'

const scheduleSchema = z.object({
  monday: z.object({ breakfast: z.string(), lunch: z.string(), dinner: z.string(), snack: z.string(), fruit: z.string(), tea: z.string() }),
  tuesday: z.object({ breakfast: z.string(), lunch: z.string(), dinner: z.string(), snack: z.string(), fruit: z.string(), tea: z.string() }),
  wednesday: z.object({ breakfast: z.string(), lunch: z.string(), dinner: z.string(), snack: z.string(), fruit: z.string(), tea: z.string() }),
  thursday: z.object({ breakfast: z.string(), lunch: z.string(), dinner: z.string(), snack: z.string(), fruit: z.string(), tea: z.string() }),
  friday: z.object({ breakfast: z.string(), lunch: z.string(), dinner: z.string(), snack: z.string(), fruit: z.string(), tea: z.string() }),
  saturday: z.object({ breakfast: z.string(), lunch: z.string(), dinner: z.string(), snack: z.string(), fruit: z.string(), tea: z.string() }),
  sunday: z.object({ breakfast: z.string(), lunch: z.string(), dinner: z.string(), snack: z.string(), fruit: z.string(), tea: z.string() }),
})

function toSchedule(map: unknown): Record<string, Record<string, string>> {
  if (!map) return {}
  if (map instanceof Map) return Object.fromEntries(map)
  return map as Record<string, Record<string, string>>
}

export const adminRouter = Router()
adminRouter.use(requireAuth)

async function deleteClientCascade(clientId: string) {
  const [transactions, assessments, plans, client] = await Promise.all([
    TransactionModel.deleteMany({ clientId }),
    AssessmentModel.deleteMany({ clientId }),
    PlanModel.deleteMany({ clientId }),
    ClientModel.deleteOne({ clientId }),
  ])
  return {
    clients: client.deletedCount,
    transactions: transactions.deletedCount,
    assessments: assessments.deletedCount,
    plans: plans.deletedCount,
  }
}

adminRouter.get('/clients', async (_req, res, next) => {
  try {
    if (!hasMongo) {
      res.status(503).json({ error: 'Database not configured (MONGODB_URI).' })
      return
    }
    const clients = await ClientModel.find().sort({ createdAt: -1 }).lean()
    const clientIds = clients.map((c) => c.clientId)

    const [transactions, assessments, plans] = await Promise.all([
      TransactionModel.find({ clientId: { $in: clientIds } }).lean(),
      AssessmentModel.find({ clientId: { $in: clientIds } }).lean(),
      PlanModel.find({ clientId: { $in: clientIds } }).lean(),
    ])

    const txByClient = new Map(transactions.map((t) => [t.clientId, t]))
    const asByClient = new Map(assessments.map((a) => [a.clientId, a]))
    const planByClient = new Map(plans.map((p) => [p.clientId, p]))

    const records = clients.map((client) => {
      const transaction = txByClient.get(client.clientId)
      const assessment = asByClient.get(client.clientId)
      const plan = planByClient.get(client.clientId)
      return {
        client: {
          clientId: client.clientId,
          fullName: client.fullName,
          email: client.email,
          phone: client.phone ?? '',
          planTier: client.planTier ?? 'essential',
        },
        transaction: transaction
          ? {
              transactionId: transaction.transactionId,
              clientId: transaction.clientId,
              amount: transaction.amount,
              status: transaction.status,
              timestamp: transaction.createdAt ?? new Date(0),
            }
          : null,
        assessment: assessment
          ?           {
              assessmentId: assessment.assessmentId,
              clientId: assessment.clientId,
              height_cm: assessment.height_cm,
              weight_kg: assessment.weight_kg,
              calculated_bmi: assessment.calculated_bmi,
              calculated_age: assessment.calculated_age ?? 0,
              gender: assessment.gender ?? 'other',
              medicalConditions: assessment.medicalConditions ?? [],
              completed: assessment.completed,
            }
          : null,
        plan: plan
          ? {
              planId: plan.planId,
              assessmentId: plan.assessmentId,
              schedule: toSchedule(plan.schedule),
              features: plan.features ?? {},
              calories: plan.calories ?? {},
              pdfUrl: plan.pdfUrl ?? '',
            }
          : null,
      }
    })

    res.json({ records })
  } catch (err) {
    next(err)
  }
})

adminRouter.get('/clients/:id', async (req, res, next) => {
  try {
    if (!hasMongo) {
      res.status(503).json({ error: 'Database not configured (MONGODB_URI).' })
      return
    }
    const client = await ClientModel.findOne({ clientId: req.params.id }).lean()
    if (!client) {
      res.status(404).json({ error: 'Client not found' })
      return
    }
    const [transaction, assessment, plan] = await Promise.all([
      TransactionModel.findOne({ clientId: client.clientId }).lean(),
      AssessmentModel.findOne({ clientId: client.clientId }).lean(),
      PlanModel.findOne({ clientId: client.clientId }).lean(),
    ])
    res.json({
      client: {
        clientId: client.clientId,
        fullName: client.fullName,
        email: client.email,
        phone: client.phone ?? '',
        planTier: client.planTier ?? 'essential',
      },
      transaction: transaction
        ? {
            transactionId: transaction.transactionId,
            clientId: transaction.clientId,
            amount: transaction.amount,
            status: transaction.status,
            timestamp: transaction.createdAt ?? new Date(0),
          }
        : null,
      assessment: assessment
        ? {
            assessmentId: assessment.assessmentId,
            clientId: assessment.clientId,
            dateOfBirth: assessment.dateOfBirth ?? '',
            height_cm: assessment.height_cm,
            weight_kg: assessment.weight_kg,
            calculated_bmi: assessment.calculated_bmi,
            calculated_age: assessment.calculated_age ?? 0,
            gender: assessment.gender ?? 'other',
            medicalConditions: assessment.medicalConditions ?? [],
            allergies: assessment.allergies ?? [],
            aversions: assessment.aversions ?? '',
            preferredProteins: assessment.preferredProteins ?? [],
            completed: assessment.completed,
          }
        : null,
      plan: plan
        ? {
            planId: plan.planId,
            assessmentId: plan.assessmentId,
            schedule: toSchedule(plan.schedule),
            features: plan.features ?? {},
            calories: plan.calories ?? {},
            directives: plan.directives ?? undefined,
            pdfUrl: plan.pdfUrl ?? '',
          }
        : null,
    })
  } catch (err) {
    next(err)
  }
})

const featureToggleSchema = z.object({
  groceryList: z.boolean().optional(),
  groceryListContent: z.string().optional(),
  recipes: z.boolean().optional(),
  recipesContent: z.string().optional(),
  mealPrep: z.boolean().optional(),
  mealPrepContent: z.string().optional(),
  exercise: z.boolean().optional(),
  exerciseContent: z.string().optional(),
  guidelines: z.boolean().optional(),
  guidelinesContent: z.string().optional(),
  portionGuide: z.boolean().optional(),
  portionGuideContent: z.string().optional(),
  lifestyleCoaching: z.boolean().optional(),
  lifestyleCoachingContent: z.string().optional(),
})

const calorieInfoSchema = z.object({
  bmr: z.number().optional(),
  tdee: z.number().optional(),
  recommendation: z.string().optional(),
})

const savePlanSchema = z.object({
  schedule: scheduleSchema,
  features: featureToggleSchema.optional(),
  calories: calorieInfoSchema.optional(),
  directives: z
    .object({ enabled: z.array(z.string()).default([]), custom: z.array(z.string()).default([]) })
    .optional(),
})

adminRouter.put('/clients/:id/plan', async (req, res, next) => {
  try {
    if (!hasMongo) {
      res.status(503).json({ error: 'Database not configured (MONGODB_URI).' })
      return
    }
    const parsed = savePlanSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message })
      return
    }
    const client = await ClientModel.findOne({ clientId: req.params.id }).lean()
    if (!client) {
      res.status(404).json({ error: 'Client not found' })
      return
    }
    const assessment = await AssessmentModel.findOne({ clientId: client.clientId }).lean()
    if (!assessment) {
      res.status(400).json({ error: 'Assessment must exist before a plan can be saved.' })
      return
    }

    const updateFields: Record<string, unknown> = {
      planId: `p-${randomUUID().slice(0, 12)}`,
      clientId: client.clientId,
      assessmentId: assessment.assessmentId,
      schedule: parsed.data.schedule,
    }
    if (parsed.data.features) updateFields.features = parsed.data.features
    if (parsed.data.calories) updateFields.calories = parsed.data.calories
    if (parsed.data.directives) updateFields.directives = parsed.data.directives

    const plan = await PlanModel.findOneAndUpdate(
      { clientId: client.clientId },
      { $set: updateFields },
      { upsert: true, new: true },
    )

    res.json({
      planId: plan.planId,
      assessmentId: plan.assessmentId,
      schedule: parsed.data.schedule,
      features: plan.features,
      calories: plan.calories,
      directives: plan.directives,
    })
  } catch (err) {
    next(err)
  }
})

// DELETE /api/admin/clients/:id — remove one client and linked records
adminRouter.delete('/clients/:id', async (req, res, next) => {
  try {
    if (!hasMongo) {
      res.status(503).json({ error: 'Database not configured (MONGODB_URI).' })
      return
    }
    const client = await ClientModel.findOne({ clientId: req.params.id }).lean()
    if (!client) {
      res.status(404).json({ error: 'Client not found' })
      return
    }
    const deleted = await deleteClientCascade(client.clientId)
    res.json({ ok: true, deleted })
  } catch (err) {
    next(err)
  }
})

// DELETE /api/admin/clients — clear all client data (requires confirm: "DELETE")
adminRouter.delete('/clients', async (req, res, next) => {
  try {
    if (!hasMongo) {
      res.status(503).json({ error: 'Database not configured (MONGODB_URI).' })
      return
    }
    const confirm = typeof req.body?.confirm === 'string' ? req.body.confirm : ''
    if (confirm !== 'DELETE') {
      res.status(400).json({ error: 'Send body { "confirm": "DELETE" } to clear all clients.' })
      return
    }
    const clients = await ClientModel.find().select('clientId').lean()
    const ids = clients.map((c) => c.clientId)
    if (ids.length === 0) {
      res.json({ ok: true, deleted: { clients: 0, transactions: 0, assessments: 0, plans: 0 } })
      return
    }
    const [transactions, assessments, plans, clientResult] = await Promise.all([
      TransactionModel.deleteMany({ clientId: { $in: ids } }),
      AssessmentModel.deleteMany({ clientId: { $in: ids } }),
      PlanModel.deleteMany({ clientId: { $in: ids } }),
      ClientModel.deleteMany({}),
    ])
    res.json({
      ok: true,
      deleted: {
        clients: clientResult.deletedCount,
        transactions: transactions.deletedCount,
        assessments: assessments.deletedCount,
        plans: plans.deletedCount,
      },
    })
  } catch (err) {
    next(err)
  }
})
