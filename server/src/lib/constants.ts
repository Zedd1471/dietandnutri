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

export const DAY_LABELS: Record<DayKey, string> = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
}

export const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snack',
  fruit: 'Fruit',
  tea: 'Tea',
}

export const PLANS = [
  { id: 'essential', name: 'Essential', price: 80000 },
  { id: 'plus', name: 'NutriPlus', price: 45000 },
  { id: 'clinical', name: 'Clinical Care', price: 80000 },
] as const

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
