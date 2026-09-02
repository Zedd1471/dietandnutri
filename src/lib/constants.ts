import type { DayKey, DaySchedule, MealType, Plan, Schedule } from './types'

export const PLANS: Plan[] = [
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

export const DAY_KEYS: DayKey[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
]

export const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack', 'fruit', 'tea']

export const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snack',
  fruit: 'Fruit',
  tea: 'Tea',
}

export const DAY_LABELS: Record<DayKey, string> = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
}

export const OTHER = 'Other'

export const MEDICAL_CONDITIONS = [
  'Weight loss',
  'Weight gain',
  'Prediabetes',
  'Type 2 Diabetes',
  'High Cholesterol',
  'Hypertension',
  'PCOS',
  'Gout',
  'GERD',
  'Chronic Kidney Disease',
  'Anemia',
  'Hypothyroidism',
] as const

export const ALLERGY_OPTIONS = [
  'Peanuts',
  'Tree nuts',
  'Gluten',
  'Lactose',
  'Eggs',
  'Shellfish',
  'Soy',
] as const

export const PROTEIN_OPTIONS = [
  'Chicken',
  'Beef',
  'Fish',
  'Eggs',
  'Beans/Legumes',
  'Tofu',
  'Crayfish',
  'Pommo',
] as const

export const OTHER_MEAL = 'Other (type below)'

export const MEAL_LIBRARY: string[] = [
  'Paten acha',
  'Oats smoothie',
  'Veggie omelette',
  'Brown rice + grilled fish',
  'Efo riro + unripe plantain',
  'Moi moi + custard',
  'Beans porridge',
  'Akara + pap',
  'Yam porridge',
  'Coconut rice + chicken',
  'Stir-fried vegetables + tofu',
  'Shrimp salad',
  'Pounded yam + egusi (small)',
  'Jollof rice + turkey',
  'Whole-wheat bread + egg',
  'Fruit bowl + Greek yogurt',
  'Baked sweet potato',
  'Vegetable soup + semolina',
  OTHER_MEAL,
]

export const SNACK_LIBRARY: string[] = [
  'Apple + 1 tbsp peanut butter',
  'Handful of mixed nuts',
  'Greek yogurt + berries',
  'Boiled egg + cucumber slices',
  'Carrot sticks + hummus',
  'Banana + small handful of walnuts',
  'Sliced mango with tajin',
  'Oat bar (homemade)',
  'Roasted plantain chips (small)',
  'Guava + groundnuts',
  OTHER_MEAL,
]

export const FRUIT_LIBRARY: string[] = [
  'Fresh fruit salad',
  'Sliced watermelon',
  'Pineapple chunks',
  'Orange slices',
  'Pear + almonds',
  'Sliced mango',
  'Guava + groundnuts',
  'Apple slices',
  'Banana',
  'Pawpaw (papaya) slices',
  OTHER_MEAL,
]

export const TEA_LIBRARY: string[] = [
  'Green tea (unsweetened)',
  'Ginger tea (unsweetened)',
  'Hibiscus (zobo) tea (unsweetened)',
  'Mint tea (unsweetened)',
  'Lemon tea (unsweetened)',
  'Cinnamon tea (unsweetened)',
  'Turmeric tea (unsweetened)',
  OTHER_MEAL,
]

export const SAFETY_LIMITS = {
  systolicBp: 180,
  diastolicBp: 110,
} as const

export const STATIC_CLINICAL_DIRECTIVES = [
  'Drink 2.5 - 3L of water daily',
  'Add 1 tablespoon of ground flaxseed daily',
  'Avoid processed meats',
  'Restrict oil to 2-3 tbsp of canola/olive oil daily',
  'No sugary drinks; limit added sugar to 1 tsp daily',
  'Eat vegetables with at least two meals daily',
] as const

export function createEmptySchedule(): Schedule {
  const day = (): DaySchedule => ({ breakfast: '', lunch: '', dinner: '', snack: '', fruit: '', tea: '' })
  return {
    monday: day(),
    tuesday: day(),
    wednesday: day(),
    thursday: day(),
    friday: day(),
    saturday: day(),
    sunday: day(),
  }
}

export function calculateIdealBodyWeight(
  gender: string,
  heightCm: number,
): number | null {
  if (!heightCm || heightCm <= 0) return null
  const heightInches = heightCm / 2.54
  const baseHeight = 60
  const diff = heightInches - baseHeight
  if (diff <= 0) return gender === 'male' ? 48 : 45.5
  const ibw = gender === 'male'
    ? 48 + 2.7 * diff
    : 45.5 + 2.2 * diff
  return Math.round(ibw * 10) / 10
}

export function createPlanId(): string {
  try {
    return crypto.randomUUID()
  } catch {
    return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
  }
}
