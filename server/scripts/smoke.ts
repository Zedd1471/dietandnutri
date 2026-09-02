import { buildPdf } from '../src/services/pdf.js'

const pdf = await buildPdf({
  planId: 'p-smoke',
  client: { fullName: 'Adaeze Okafor', email: 'adaeze@example.com', calculated_bmi: 30.1 },
  assessment: {
    medicalConditions: ['Prediabetes', 'High Cholesterol'],
    allergies: ['Peanuts'],
    preferredProteins: ['Fish', 'Chicken'],
  },
  schedule: {
    monday: { breakfast: 'Oats smoothie', lunch: 'Efo riro + unripe plantain', dinner: 'Grilled fish + salad' },
    tuesday: { breakfast: 'Whole-wheat bread + egg', lunch: 'Brown rice + grilled fish', dinner: 'Vegetable soup + semolina' },
    wednesday: { breakfast: 'Fruit bowl + Greek yogurt', lunch: 'Moi moi + custard', dinner: 'Yam porridge' },
    thursday: { breakfast: 'Akara + pap', lunch: 'Beans porridge', dinner: 'Stir-fried vegetables + tofu' },
    friday: { breakfast: 'Veggie omelette', lunch: 'Coconut rice + chicken', dinner: 'Shrimp salad' },
    saturday: { breakfast: 'Oats smoothie', lunch: 'Jollof rice + turkey', dinner: 'Pounded yam + egusi (small)' },
    sunday: { breakfast: 'Paten acha', lunch: 'Baked sweet potato', dinner: 'Brown rice + grilled fish' },
  },
  constraints: ['Limit sodium to < 2000 mg/day'],
  directives: ['Drink 2.5 - 3L of water daily'],
})

console.log(`PDF bytes: ${pdf.length}`)
