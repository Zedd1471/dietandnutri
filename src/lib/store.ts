import type { Assessment, Client, DayKey, DaySchedule, DietPlan, MealType, Schedule, Transaction } from './types'

export interface ClientRecord {
  client: Client
  transaction: Transaction | null
  assessment?: Assessment
  plan?: DietPlan
}

const ROTATION_DAYS: DayKey[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
]

const ROTATION_MEALS: Record<MealType, string[]> = {
  breakfast: [
    'Oats smoothie',
    'Whole-wheat bread + egg',
    'Fruit bowl + Greek yogurt',
    'Akara + pap',
    'Veggie omelette',
    'Paten acha',
  ],
  lunch: [
    'Brown rice + grilled fish',
    'Moi moi + custard',
    'Beans porridge + plantain',
    'Chicken salad + sweet potato',
    'Jollof rice + turkey (small)',
    'Yam porridge',
  ],
  dinner: [
    'Grilled fish + salad',
    'Vegetable soup + eba (small)',
    'Stir-fried vegetables + tofu',
    'Tomato stew + brown rice',
    'Pounded yam + egusi (small)',
    'Baked chicken + greens',
  ],
  snack: [
    'Greek yogurt + berries',
    'Apple + peanut butter',
    'Boiled egg + cucumber',
    'Carrot sticks + hummus',
    'Mixed nuts',
    'Pear + almonds',
  ],
  fruit: ['Sliced watermelon', 'Pineapple chunks', 'Orange slices', 'Guava + groundnuts'],
  tea: [
    'Green tea (unsweetened)',
    'Ginger tea (unsweetened)',
    'Hibiscus (zobo) tea (unsweetened)',
    'Mint tea (unsweetened)',
  ],
}

function rotateSchedule(offset: number): Schedule {
  const schedule = {} as Schedule
  for (let d = 0; d < ROTATION_DAYS.length; d++) {
    const day = {} as DaySchedule
    for (const meal of Object.keys(ROTATION_MEALS) as MealType[]) {
      const options = ROTATION_MEALS[meal]
      day[meal] = options[(offset + d) % options.length]
    }
    schedule[ROTATION_DAYS[d]] = day
  }
  return schedule
}

const TIER_PRICE: Record<string, number> = {
  essential: 80000,
  plus: 100000,
  clinical: 150000,
}

export function getMockClients(): ClientRecord[] {
  const now = Date.now()
  const day = 86_400_000

  return [
    {
      client: {
        clientId: 'c-1001',
        fullName: 'Adaeze Okafor',
        email: 'adaeze.okafor@example.com',
        phone: '+234 801 234 5678',
        planTier: 'plus',
      },
      transaction: {
        transactionId: 'PSK-9F2K1A',
        clientId: 'c-1001',
        amount: 45000,
        status: 'success',
        timestamp: new Date(now - 2 * day),
      },
      assessment: {
        assessmentId: 'a-2001',
        clientId: 'c-1001',
        height_cm: 165,
        weight_kg: 82,
        calculated_bmi: 30.1,
        calculated_age: 34,
        gender: 'female',
        medicalConditions: ['Prediabetes', 'High Cholesterol'],
        completed: true,
      },
      plan: {
        planId: 'p-3001',
        assessmentId: 'a-2001',
        schedule: {
          monday: {
            breakfast: 'Oats smoothie',
            lunch: 'Efo riro + unripe plantain',
            dinner: 'Grilled fish + salad',
            snack: 'Greek yogurt + berries',
            fruit: 'Sliced watermelon',
            tea: 'Green tea (unsweetened)',
          },
          tuesday: {
            breakfast: 'Whole-wheat bread + egg',
            lunch: 'Brown rice + grilled fish',
            dinner: 'Vegetable soup + semolina',
            snack: 'Apple + peanut butter',
            fruit: 'Pineapple chunks',
            tea: 'Ginger tea (unsweetened)',
          },
          wednesday: {
            breakfast: 'Fruit bowl + Greek yogurt',
            lunch: 'Moi moi + custard',
            dinner: 'Yam porridge',
            snack: 'Boiled egg + cucumber',
            fruit: 'Orange slices',
            tea: 'Hibiscus (zobo) tea (unsweetened)',
          },
          thursday: {
            breakfast: 'Akara + pap',
            lunch: 'Beans porridge',
            dinner: 'Stir-fried vegetables + tofu',
            snack: 'Carrot sticks + hummus',
            fruit: 'Fresh fruit salad',
            tea: 'Mint tea (unsweetened)',
          },
          friday: {
            breakfast: 'Veggie omelette',
            lunch: 'Coconut rice + chicken',
            dinner: 'Shrimp salad',
            snack: 'Banana + walnuts',
            fruit: 'Pear + almonds',
            tea: 'Lemon tea (unsweetened)',
          },
          saturday: {
            breakfast: 'Oats smoothie',
            lunch: 'Jollof rice + turkey',
            dinner: 'Pounded yam + egusi (small)',
            snack: 'Mixed nuts',
            fruit: 'Sliced mango',
            tea: 'Green tea (unsweetened)',
          },
          sunday: {
            breakfast: 'Paten acha',
            lunch: 'Baked sweet potato',
            dinner: 'Brown rice + grilled fish',
            snack: 'Sliced mango',
            fruit: 'Guava + groundnuts',
            tea: 'Ginger tea (unsweetened)',
          },
        },
        pdfUrl: '',
      },
    },
    {
      client: {
        clientId: 'c-1002',
        fullName: 'Tunde Bakare',
        email: 'tunde.bakare@example.com',
        phone: '+234 809 876 5432',
        planTier: 'essential',
      },
      transaction: {
        transactionId: 'PSK-5M8T2C',
        clientId: 'c-1002',
        amount: 45000,
        status: 'success',
        timestamp: new Date(now - 5 * day),
      },
      assessment: {
        assessmentId: 'a-2002',
        clientId: 'c-1002',
        height_cm: 178,
        weight_kg: 96,
        calculated_bmi: 30.3,
        calculated_age: 42,
        gender: 'male',
        medicalConditions: ['Hypertension'],
        completed: true,
      },
      plan: {
        planId: 'p-3002',
        assessmentId: 'a-2002',
        schedule: {
          monday: {
            breakfast: 'Akara + pap',
            lunch: 'Beans porridge',
            dinner: 'Grilled chicken + salad',
            snack: 'Apple + peanut butter',
            fruit: 'Pineapple chunks',
            tea: 'Green tea (unsweetened)',
          },
          tuesday: {
            breakfast: 'Fruit bowl + Greek yogurt',
            lunch: 'Brown rice + grilled fish',
            dinner: 'Stir-fried vegetables + tofu',
            snack: 'Greek yogurt + berries',
            fruit: 'Sliced watermelon',
            tea: 'Hibiscus (zobo) tea (unsweetened)',
          },
          wednesday: {
            breakfast: 'Oats smoothie',
            lunch: 'Efo riro + unripe plantain',
            dinner: 'Shrimp salad',
            snack: 'Boiled egg + cucumber',
            fruit: 'Orange slices',
            tea: 'Ginger tea (unsweetened)',
          },
          thursday: {
            breakfast: 'Whole-wheat bread + egg',
            lunch: 'Coconut rice + chicken',
            dinner: 'Vegetable soup + semolina',
            snack: 'Carrot sticks + hummus',
            fruit: 'Fresh fruit salad',
            tea: 'Mint tea (unsweetened)',
          },
          friday: {
            breakfast: 'Veggie omelette',
            lunch: 'Moi moi + custard',
            dinner: 'Baked sweet potato',
            snack: 'Banana + walnuts',
            fruit: 'Pear + almonds',
            tea: 'Lemon tea (unsweetened)',
          },
          saturday: {
            breakfast: 'Paten acha',
            lunch: 'Jollof rice + turkey',
            dinner: 'Yam porridge',
            snack: 'Mixed nuts',
            fruit: 'Sliced mango',
            tea: 'Green tea (unsweetened)',
          },
          sunday: {
            breakfast: 'Oats smoothie',
            lunch: 'Beans porridge',
            dinner: 'Pounded yam + egusi (small)',
            snack: 'Sliced mango',
            fruit: 'Guava + groundnuts',
            tea: 'Ginger tea (unsweetened)',
          },
        },
        pdfUrl: 'https://example.com/plan-2002.pdf',
      },
    },
    {
      client: {
        clientId: 'c-1003',
        fullName: 'Ngozi Eze',
        email: 'ngozi.eze@example.com',
        phone: '+234 806 112 2334',
        planTier: 'clinical',
      },
      transaction: {
        transactionId: 'PSK-2H4J9Q',
        clientId: 'c-1003',
        amount: 45000,
        status: 'success',
        timestamp: new Date(now - 1 * day),
      },
      assessment: {
        assessmentId: 'a-2003',
        clientId: 'c-1003',
        height_cm: 158,
        weight_kg: 91,
        calculated_bmi: 36.5,
        calculated_age: 28,
        gender: 'female',
        medicalConditions: ['PCOS', 'Prediabetes'],
        completed: true,
      },
    },
    {
      client: {
        clientId: 'c-1004',
        fullName: 'Ibrahim Musa',
        email: 'ibrahim.musa@example.com',
        phone: '+234 802 445 5667',
      },
      transaction: {
        transactionId: 'PSK-7X3K1P',
        clientId: 'c-1004',
        amount: 45000,
        status: 'pending',
        timestamp: new Date(now - 3 * 60 * 60 * 1000),
      },
    },
    {
      client: {
        clientId: 'c-1005',
        fullName: 'Chidinma Agu',
        email: 'chidinma.agu@example.com',
        phone: '+234 803 111 2233',
        planTier: 'plus',
      },
      transaction: {
        transactionId: 'PSK-3B7N5D',
        clientId: 'c-1005',
        amount: TIER_PRICE.plus,
        status: 'success',
        timestamp: new Date(now - 6 * day),
      },
      assessment: {
        assessmentId: 'a-2005',
        clientId: 'c-1005',
        height_cm: 162,
        weight_kg: 72,
        calculated_bmi: 27.4,
        calculated_age: 31,
        gender: 'female',
        medicalConditions: ['Insulin resistance'],
        completed: true,
      },
      plan: { planId: 'p-3005', assessmentId: 'a-2005', schedule: rotateSchedule(1), pdfUrl: '' },
    },
    {
      client: {
        clientId: 'c-1006',
        fullName: 'Emeka Nwosu',
        email: 'emeka.nwosu@example.com',
        phone: '+234 805 333 4455',
        planTier: 'essential',
      },
      transaction: {
        transactionId: 'PSK-8C2R4W',
        clientId: 'c-1006',
        amount: TIER_PRICE.essential,
        status: 'success',
        timestamp: new Date(now - 9 * day),
      },
      assessment: {
        assessmentId: 'a-2006',
        clientId: 'c-1006',
        height_cm: 174,
        weight_kg: 73,
        calculated_bmi: 24.1,
        calculated_age: 36,
        gender: 'male',
        medicalConditions: [],
        completed: true,
      },
      plan: { planId: 'p-3006', assessmentId: 'a-2006', schedule: rotateSchedule(2), pdfUrl: '' },
    },
    {
      client: {
        clientId: 'c-1007',
        fullName: 'Aisha Bello',
        email: 'aisha.bello@example.com',
        phone: '+234 806 555 6677',
        planTier: 'clinical',
      },
      transaction: {
        transactionId: 'PSK-1D9F6K',
        clientId: 'c-1007',
        amount: TIER_PRICE.clinical,
        status: 'success',
        timestamp: new Date(now - 12 * day),
      },
      assessment: {
        assessmentId: 'a-2007',
        clientId: 'c-1007',
        height_cm: 160,
        weight_kg: 84,
        calculated_bmi: 32.8,
        calculated_age: 44,
        gender: 'female',
        medicalConditions: ['Hypertension', 'High Cholesterol'],
        completed: true,
      },
      plan: { planId: 'p-3007', assessmentId: 'a-2007', schedule: rotateSchedule(3), pdfUrl: '' },
    },
    {
      client: {
        clientId: 'c-1008',
        fullName: 'Kelechi Obi',
        email: 'kelechi.obi@example.com',
        phone: '+234 807 777 8899',
        planTier: 'plus',
      },
      transaction: {
        transactionId: 'PSK-5H3J8M',
        clientId: 'c-1008',
        amount: TIER_PRICE.plus,
        status: 'success',
        timestamp: new Date(now - 15 * day),
      },
      assessment: {
        assessmentId: 'a-2008',
        clientId: 'c-1008',
        height_cm: 168,
        weight_kg: 84,
        calculated_bmi: 29.6,
        calculated_age: 29,
        gender: 'male',
        medicalConditions: ['Prediabetes'],
        completed: true,
      },
      plan: { planId: 'p-3008', assessmentId: 'a-2008', schedule: rotateSchedule(4), pdfUrl: '' },
    },
    {
      client: {
        clientId: 'c-1009',
        fullName: 'Funmilayo Adeyemi',
        email: 'funmilayo.adeyemi@example.com',
        phone: '+234 808 999 0011',
        planTier: 'essential',
      },
      transaction: {
        transactionId: 'PSK-2K7L9P',
        clientId: 'c-1009',
        amount: TIER_PRICE.essential,
        status: 'success',
        timestamp: new Date(now - 18 * day),
      },
      assessment: {
        assessmentId: 'a-2009',
        clientId: 'c-1009',
        height_cm: 165,
        weight_kg: 61,
        calculated_bmi: 22.3,
        calculated_age: 40,
        gender: 'female',
        medicalConditions: [],
        completed: true,
      },
      plan: { planId: 'p-3009', assessmentId: 'a-2009', schedule: rotateSchedule(5), pdfUrl: '' },
    },
    {
      client: {
        clientId: 'c-1010',
        fullName: 'Sani Abdullahi',
        email: 'sani.abdullahi@example.com',
        phone: '+234 809 121 3434',
        planTier: 'clinical',
      },
      transaction: {
        transactionId: 'PSK-6M4Q2X',
        clientId: 'c-1010',
        amount: TIER_PRICE.clinical,
        status: 'success',
        timestamp: new Date(now - 21 * day),
      },
      assessment: {
        assessmentId: 'a-2010',
        clientId: 'c-1010',
        height_cm: 176,
        weight_kg: 97,
        calculated_bmi: 31.2,
        calculated_age: 48,
        gender: 'male',
        medicalConditions: ['Type 2 Diabetes', 'Hypertension'],
        completed: true,
      },
      plan: { planId: 'p-3010', assessmentId: 'a-2010', schedule: rotateSchedule(6), pdfUrl: '' },
    },
    {
      client: {
        clientId: 'c-1011',
        fullName: 'Blessing Okonkwo',
        email: 'blessing.okonkwo@example.com',
        phone: '+234 810 232 4545',
        planTier: 'plus',
      },
      transaction: {
        transactionId: 'PSK-9V5Z1C',
        clientId: 'c-1011',
        amount: TIER_PRICE.plus,
        status: 'success',
        timestamp: new Date(now - 25 * day),
      },
      assessment: {
        assessmentId: 'a-2011',
        clientId: 'c-1011',
        height_cm: 170,
        weight_kg: 75,
        calculated_bmi: 26.0,
        calculated_age: 33,
        gender: 'female',
        medicalConditions: [],
        completed: true,
      },
      plan: { planId: 'p-3011', assessmentId: 'a-2011', schedule: rotateSchedule(0), pdfUrl: '' },
    },
    {
      client: {
        clientId: 'c-1012',
        fullName: 'Yusuf Danjuma',
        email: 'yusuf.danjuma@example.com',
        phone: '+234 811 343 5656',
      },
      transaction: {
        transactionId: 'PSK-4T8B7N',
        clientId: 'c-1012',
        amount: TIER_PRICE.essential,
        status: 'pending',
        timestamp: new Date(now - 4 * 60 * 60 * 1000),
      },
    },
    {
      client: {
        clientId: 'c-1013',
        fullName: 'Chioma Anyanwu',
        email: 'chioma.anyanwu@example.com',
        phone: '+234 812 454 6767',
        planTier: 'clinical',
      },
      transaction: {
        transactionId: 'PSK-7Y1G3H',
        clientId: 'c-1013',
        amount: TIER_PRICE.clinical,
        status: 'success',
        timestamp: new Date(now - 28 * day),
      },
      assessment: {
        assessmentId: 'a-2013',
        clientId: 'c-1013',
        height_cm: 155,
        weight_kg: 81,
        calculated_bmi: 33.5,
        calculated_age: 38,
        gender: 'female',
        medicalConditions: ['PCOS', 'Insulin resistance'],
        completed: true,
      },
      plan: { planId: 'p-3013', assessmentId: 'a-2013', schedule: rotateSchedule(1), pdfUrl: '' },
    },
    {
      client: {
        clientId: 'c-1014',
        fullName: 'Halima Suleiman',
        email: 'halima.suleiman@example.com',
        phone: '+234 813 565 7878',
        planTier: 'plus',
      },
      transaction: {
        transactionId: 'PSK-3J6K5L',
        clientId: 'c-1014',
        amount: TIER_PRICE.plus,
        status: 'success',
        timestamp: new Date(now - 33 * day),
      },
      assessment: {
        assessmentId: 'a-2014',
        clientId: 'c-1014',
        height_cm: 167,
        weight_kg: 67,
        calculated_bmi: 23.8,
        calculated_age: 27,
        gender: 'female',
        medicalConditions: [],
        completed: true,
      },
      plan: { planId: 'p-3014', assessmentId: 'a-2014', schedule: rotateSchedule(2), pdfUrl: '' },
    },
    {
      client: {
        clientId: 'c-1015',
        fullName: 'Oluwaseun Ajayi',
        email: 'oluwaseun.ajayi@example.com',
        phone: '+234 814 676 8989',
      },
      transaction: {
        transactionId: 'PSK-8P2D4F',
        clientId: 'c-1015',
        amount: TIER_PRICE.essential,
        status: 'failed',
        timestamp: new Date(now - 30 * day),
      },
    },
    {
      client: {
        clientId: 'c-1016',
        fullName: 'Maryam Lawal',
        email: 'maryam.lawal@example.com',
        phone: '+234 815 787 9090',
        planTier: 'plus',
      },
      transaction: {
        transactionId: 'PSK-5R9S6A',
        clientId: 'c-1016',
        amount: TIER_PRICE.plus,
        status: 'success',
        timestamp: new Date(now - 38 * day),
      },
      assessment: {
        assessmentId: 'a-2016',
        clientId: 'c-1016',
        height_cm: 163,
        weight_kg: 77,
        calculated_bmi: 28.9,
        calculated_age: 35,
        gender: 'female',
        medicalConditions: ['High Cholesterol'],
        completed: true,
      },
      plan: { planId: 'p-3016', assessmentId: 'a-2016', schedule: rotateSchedule(3), pdfUrl: '' },
    },
  ]
}

export function getMockAdminCredentials(): { email: string; password: string } {
  return { email: 'clinician@dietnutriplus.com', password: 'dietplus-admin' }
}

function toDate(value: Date | string | number | null | undefined): Date | undefined {
  if (value == null) return undefined
  const d = value instanceof Date ? value : new Date(value)
  return Number.isNaN(d.getTime()) ? undefined : d
}

export function normalizeClientRecords(raw: ClientRecord[] | null | undefined): ClientRecord[] {
  if (!Array.isArray(raw)) return []
  return raw.map((r) => {
    const timestamp = toDate(r.transaction?.timestamp)
    return {
      ...r,
      assessment: r.assessment ?? undefined,
      plan: r.plan ?? undefined,
      transaction:
        r.transaction && timestamp
          ? { ...r.transaction, timestamp }
          : null,
    }
  })
}
