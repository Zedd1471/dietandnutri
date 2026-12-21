import { PlanConfigModel } from '../models/PlanConfig.js'
import { hasMongo } from '../config/env.js'

export type PlanTier = 'essential' | 'plus' | 'clinical'

export interface EffectivePlan {
  id: PlanTier
  name: string
  price: number
  discountPercent: number
  discountLabel: string
  finalPrice: number
  billing: string
  description: string
  features: string[]
  featured?: boolean
}

export const DEFAULT_PLANS: readonly Omit<EffectivePlan, 'discountPercent' | 'discountLabel' | 'finalPrice'>[] = [
  {
    id: 'essential',
    name: 'Essential',
    price: 80000,
    billing: 'one-time',
    description: 'A comprehensive nutrition foundation with personalised guidance.',
    features: [
      'Comprehensive Nutrition Assessment',
      'Initial Nutrition Consultation (1 hour)',
      'Personalized Diet Plan',
      'Nutrition Counselling',
      'Dietary Guidelines',
      'Portion Size Guide',
      'One Follow-up Consultation (after 2 weeks)',
    ],
  },
  {
    id: 'plus',
    name: 'NutriPlus',
    price: 100000,
    billing: 'one-time',
    description: 'Enhanced plan with ongoing support and practical tools.',
    features: [
      'Everything in Essential',
      'Grocery Shopping List',
      'Healthy Recipe Ideas',
      'Meal Prep Tips',
      'Exercise Recommendations',
      '4 Weeks WhatsApp Support',
      '1 Meal Plan Review & Adjustment (if needed)',
    ],
    featured: true,
  },
  {
    id: 'clinical',
    name: 'Premium',
    price: 150000,
    billing: 'one-time',
    description: 'Full clinical care with weekly monitoring and lifestyle coaching.',
    features: [
      'Everything in NutriPlus',
      'Weekly Progress Evaluation & Monitoring (4 weeks)',
      'Weekly Accountability Check-ins',
      'Unlimited Meal Plan Reviews & Adjustments',
      'Priority WhatsApp Support (4 weeks)',
      'Lifestyle & Habit Coaching',
    ],
  },
]

export function computeFinalPrice(price: number, discountPercent: number): number {
  const pct = Math.min(99, Math.max(0, discountPercent))
  return Math.max(0, Math.round(price * (1 - pct / 100)))
}

export async function getEffectivePlans(): Promise<EffectivePlan[]> {
  let overrides = new Map<string, { name?: string | null; price: number; discountPercent: number; discountLabel: string }>()
  if (hasMongo) {
    try {
      const docs = await PlanConfigModel.find().lean()
      overrides = new Map(
        docs.map((d) => [
          d.planId,
          {
            name: d.name,
            price: d.price,
            discountPercent: d.discountPercent ?? 0,
            discountLabel: d.discountLabel ?? '',
          },
        ]),
      )
    } catch {
      // Fallback to defaults if DB query fails transiently
    }
  }

  return DEFAULT_PLANS.map((base) => {
    const ov = overrides.get(base.id)
    const price = ov ? ov.price : base.price
    const discountPercent = ov ? ov.discountPercent : 0
    const discountLabel = ov ? ov.discountLabel : ''
    const name = ov?.name?.trim() ? ov.name.trim() : base.name
    return {
      ...base,
      name,
      price,
      discountPercent,
      discountLabel,
      finalPrice: computeFinalPrice(price, discountPercent),
    }
  })
}

export async function getEffectivePlan(id: PlanTier): Promise<EffectivePlan> {
  const plans = await getEffectivePlans()
  return plans.find((p) => p.id === id) ?? plans[0]
}
