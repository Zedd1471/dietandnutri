import { Router } from 'express'
import { z } from 'zod'
import { PlanConfigModel } from '../models/PlanConfig.js'
import { computeFinalPrice, getEffectivePlan, getEffectivePlans, type PlanTier } from '../lib/planPricing.js'
import { requireAuth } from '../middleware/auth.js'
import { hasMongo } from '../config/env.js'

const planIdSchema = z.enum(['essential', 'plus', 'clinical'])

const updatePlanSchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  price: z.number().int().min(100, 'Price must be at least ₦100').max(50_000_000),
  discountPercent: z.number().int().min(0).max(99).default(0),
  discountLabel: z.string().trim().max(40).optional().default(''),
})

export const plansRouter = Router()

plansRouter.get('/', async (_req, res, next) => {
  try {
    const plans = await getEffectivePlans()
    res.json({ plans })
  } catch (err) {
    next(err)
  }
})

export const adminPlansRouter = Router()
adminPlansRouter.use(requireAuth)

adminPlansRouter.get('/', async (_req, res, next) => {
  try {
    const plans = await getEffectivePlans()
    res.json({ plans })
  } catch (err) {
    next(err)
  }
})

adminPlansRouter.put('/:id', async (req, res, next) => {
  try {
    if (!hasMongo) {
      res.status(503).json({ error: 'Database not configured (MONGODB_URI).' })
      return
    }
    const idParsed = planIdSchema.safeParse(req.params.id)
    if (!idParsed.success) {
      res.status(400).json({ error: 'Unknown plan identifier.' })
      return
    }
    const bodyParsed = updatePlanSchema.safeParse(req.body)
    if (!bodyParsed.success) {
      res.status(400).json({ error: bodyParsed.error.issues[0].message })
      return
    }

    const planId: PlanTier = idParsed.data
    const { name, price, discountPercent, discountLabel } = bodyParsed.data
    const finalPrice = computeFinalPrice(price, discountPercent)
    if (finalPrice < 100) {
      res.status(400).json({ error: 'Discounted final price must be at least ₦100 for Paystack.' })
      return
    }

    const update: Record<string, unknown> = {
      planId,
      price,
      discountPercent,
      discountLabel: discountPercent > 0 ? discountLabel : '',
    }
    if (name) update.name = name

    await PlanConfigModel.findOneAndUpdate(
      { planId },
      { $set: update },
      { upsert: true, new: true },
    )

    const plan = await getEffectivePlan(planId)
    res.json({ plan })
  } catch (err) {
    next(err)
  }
})
