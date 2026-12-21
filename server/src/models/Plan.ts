import { Schema, model, type InferSchemaType } from 'mongoose'

const dayScheduleSchema = new Schema(
  { breakfast: String, lunch: String, dinner: String, snack: String, fruit: String, tea: String },
  { _id: false },
)

const featureToggleSchema = new Schema(
  {
    groceryList: { type: Boolean, default: false },
    groceryListContent: { type: String, default: '' },
    recipes: { type: Boolean, default: false },
    recipesContent: { type: String, default: '' },
    mealPrep: { type: Boolean, default: false },
    mealPrepContent: { type: String, default: '' },
    exercise: { type: Boolean, default: false },
    exerciseContent: { type: String, default: '' },
    guidelines: { type: Boolean, default: false },
    guidelinesContent: { type: String, default: '' },
    portionGuide: { type: Boolean, default: false },
    portionGuideContent: { type: String, default: '' },
    lifestyleCoaching: { type: Boolean, default: false },
    lifestyleCoachingContent: { type: String, default: '' },
  },
  { _id: false },
)

const calorieInfoSchema = new Schema(
  {
    bmr: { type: Number, default: 0 },
    tdee: { type: Number, default: 0 },
    recommendation: { type: String, default: '' },
  },
  { _id: false },
)

const directivesSchema = new Schema(
  {
    enabled: { type: [String], default: [] },
    custom: { type: [String], default: [] },
  },
  { _id: false },
)

const planSchema = new Schema(
  {
    planId: { type: String, required: true, unique: true },
    clientId: { type: String, required: true, index: true },
    assessmentId: { type: String, required: true, index: true },
    schedule: { type: Map, of: dayScheduleSchema, default: {} },
    features: { type: featureToggleSchema, default: () => ({}) },
    calories: { type: calorieInfoSchema, default: () => ({}) },
    directives: { type: directivesSchema, default: () => ({}) },
    pdfUrl: { type: String, default: '' },
  },
  { timestamps: true },
)

export type Plan = InferSchemaType<typeof planSchema>

export const PlanModel = model('Plan', planSchema)
