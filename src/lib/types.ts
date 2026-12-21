export type TransactionStatus = 'pending' | 'success' | 'failed'

export type OrderStatus = 'pending' | 'paid' | 'failed' | 'fulfilled'

export interface StoreOrderItem {
  productId: string
  name: string
  quantity: number
  unitPrice: number
  salePrice: number
}

export interface StoreOrder {
  orderId: string
  items: StoreOrderItem[]
  total: number
  customerName: string
  customerEmail: string
  customerPhone?: string
  customerAddress?: string
  paymentReference?: string
  status: OrderStatus
  channel?: string
  createdAt?: string
}

export interface Client {
  clientId: string
  fullName: string
  email: string
  phone?: string
  dateOfBirth?: string
  planTier?: string
}

export interface Transaction {
  transactionId: string
  clientId: string
  amount: number
  status: TransactionStatus
  timestamp: Date
}

export type MedicalCondition = string

export interface Assessment {
  assessmentId: string
  clientId: string
  height_cm: number
  weight_kg: number
  calculated_bmi: number
  calculated_age: number
  gender: string
  medicalConditions: MedicalCondition[]
  completed: boolean
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'fruit' | 'tea'

export type DayKey =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday'

export type DaySchedule = Record<MealType, string>

export type Schedule = Record<DayKey, DaySchedule>

export interface DietPlan {
  planId: string
  assessmentId: string
  schedule: Schedule
  pdfUrl?: string
  features?: PlanFeatures
  calories?: CalorieInfo
  directives?: PlanDirectives
}

export interface PlanDirectives {
  enabled: string[]
  custom: string[]
}

export interface PlanFeatures {
  groceryList: boolean
  groceryListContent: string
  recipes: boolean
  recipesContent: string
  mealPrep: boolean
  mealPrepContent: string
  exercise: boolean
  exerciseContent: string
  guidelines: boolean
  guidelinesContent: string
  portionGuide: boolean
  portionGuideContent: string
  lifestyleCoaching: boolean
  lifestyleCoachingContent: string
}

export interface CalorieInfo {
  bmr: number
  tdee: number
  recommendation: string
}

export type PlanTier = 'essential' | 'plus' | 'clinical'

export interface Plan {
  id: PlanTier
  name: string
  price: number
  discountPercent?: number
  discountLabel?: string
  finalPrice?: number
  billing: string
  description: string
  features: string[]
  featured?: boolean
}
