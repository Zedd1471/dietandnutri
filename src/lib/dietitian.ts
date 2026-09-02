export interface Experience {
  role: string
  org: string
  location: string
  period: string
}

export interface Conference {
  name: string
  location: string
  year: string
}

export interface Membership {
  name: string
  detail?: string
}

export const DIETITIAN = {
  name: 'Zainab Ismaila Hamasani',
  title: 'Registered Dietitian & Clinical Nutritionist',
  location: 'Yola, Adamawa State, Nigeria',
  email: 'info.dietandnutriplus@gmail.com',
  phone: '08089998106',
  whatsapp: '+2348089998106',
  bio: "Licensed dietitian specialising in medical nutrition therapy and practical, everyday meal plans — with clinical experience across Nigeria and Turkey.",
  specialties: [
    'Medical Nutrition Therapy',
    'Weight management',
    'Diabetes & cholesterol care',
    'Hypertension & renal diets',
    'PCOS & hormonal health',
    'Infant & child nutrition (SAM/MAM)',
    'Nutrition education',
  ],
  experience: [
    {
      role: 'Dietitian I',
      org: 'Modibbo Adama University Teaching Hospital',
      location: 'Yola, Nigeria',
      period: '2025 — Present',
    },
    {
      role: 'Head Nutritionist',
      org: 'Unity Multispecialty Hospital',
      location: 'Yola, Nigeria',
      period: 'Jun 2022 — Nov 2023',
    },
    {
      role: 'Medical Dietitian — NYSC',
      org: 'National Hospital',
      location: 'Abuja, Nigeria',
      period: 'May 2021 — Apr 2022',
    },
    {
      role: 'Dietetics Trainee',
      org: 'National Hospital',
      location: 'Abuja, Nigeria',
      period: 'Apr 2019 — Sep 2019',
    },
    {
      role: 'Intern Dietitian',
      org: 'Okan University Hospital',
      location: 'Istanbul, Turkey',
      period: 'Sep 2019 — Mar 2020',
    },
  ] satisfies Experience[],
  education: {
    degree: 'BSc Nutrition and Dietetics',
    school: 'Okan University',
    location: 'Istanbul, Turkey',
    period: '2015 — 2020',
  },
  memberships: [
    { name: 'Institute for Dietetics in Nigeria', detail: 'Licensed Dietitian' },
    { name: 'Institute for Dietetics in Nigeria', detail: 'Member' },
    { name: 'International Confederation of Dietetics Associations', detail: 'Member' },
  ] satisfies Membership[],
  conferences: [
    {
      name: 'Curbing Food Insecurity and Malnutrition: Dietitians to the Rescue',
      location: 'Keffi, Nigeria',
      year: '2024',
    },
    {
      name: 'International Conference on Food Sciences and Clinical Nutrition',
      location: 'Istanbul, Turkey',
      year: '2019',
    },
    {
      name: 'Bariatric Surgery and Eating Disorders: Multidisciplinary Observation Symposium',
      location: 'Istanbul, Turkey',
      year: '2020',
    },
    {
      name: 'Food & Nutrition Conference & Expo',
      location: 'Pennsylvania, USA',
      year: '2019',
    },
  ] satisfies Conference[],
}
