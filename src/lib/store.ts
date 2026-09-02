import type { Assessment, Client, DietPlan, Transaction } from './types'

export interface ClientRecord {
  client: Client
  transaction: Transaction | null
  assessment?: Assessment
  plan?: DietPlan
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
  ]
}

export function getMockAdminCredentials(): { email: string; password: string } {
  return { email: 'clinician@dietnutriplus.com', password: 'dietplus-admin' }
}
