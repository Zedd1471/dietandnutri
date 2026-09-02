# Diet & NutriPlus — Clinical Automation Platform

Frontend scaffold (Vite + React + TypeScript, strict mode) for the Diet & NutriPlus clinical dietetics platform.

## Stack

- **React 19 + Vite 8 + TypeScript** (strict, no `any`)
- **react-router-dom v7** — public funnel + protected admin routes
- **React Hook Form + Zod** — multi-step clinical intake validation
- **Oxlint** — linting

## Routes

| Route | Description |
| --- | --- |
| `/` | Landing page |
| `/pricing` | Tiered plans; Paystack checkout modal (sandbox) |
| `/intake` | 3-step clinical assessment (anthropometrics → medical → dietary) |
| `/intake/success` | Submission confirmation |
| `/admin/login` | Clinician sign-in (sandbox) |
| `/admin/clients` | Client registry dashboard |
| `/admin/build/:id` | 7-day × 3-meal matrix with constraint sidebar + PDF generation trigger |

## Commands

```bash
npm install
npm run dev      # local dev server
npm run build    # tsc -b && vite build
npm run lint     # oxlint
npm run preview  # preview the production build
```

## Sandbox notes

- Admin login: `clinician@dietnutriplus.com` / `dietplus-admin`
- Client/transaction/assessment data lives in `src/lib/store.ts` as typed mock records until MongoDB + Mongoose are wired.
- "Generate Document" POSTs to `/api/generate-pdf` (stub). The production path is an AWS Lambda (Python/ReportLab) returning a pre-signed S3 URL.
