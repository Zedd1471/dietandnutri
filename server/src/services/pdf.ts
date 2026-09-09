import path from 'node:path'
import { fileURLToPath } from 'node:url'
import PDFDocument from 'pdfkit'
import { env, hasAws } from '../config/env.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const LOGO_PATH = path.resolve(__dirname, '../../../src/assets/DN logo.png')

export interface PdfInput {
  planId: string
  client: { fullName: string; email: string; calculated_bmi: number; calculated_age: number }
  assessment: {
    medicalConditions: string[]
    allergies: string[]
    preferredProteins: string[]
  }
  schedule: Record<string, Record<string, string>>
  constraints: string[]
  directives: string[]
  features?: Record<string, unknown>
  calories?: { bmr?: number; tdee?: number; recommendation?: string }
  planPurpose?: string
}

const COLORS = {
  ink: '#0d241b',
  muted: '#56705f',
  primary: '#0e6b4c',
  accent: '#0d9488',
  band: '#0a3d2e',
  cell: '#e5f2ea',
  line: '#cfe3d7',
}

const DAY_KEYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack', 'fruit', 'tea'] as const
const MEAL_LABELS = ['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Fruit', 'Tea']

const PAGE_WIDTH = 595.28
const PAGE_HEIGHT = 841.89
const MARGIN = 48
const CONTENT = PAGE_WIDTH - MARGIN * 2

const FEATURE_SECTIONS: { key: string; label: string; contentKey: string }[] = [
  { key: 'guidelines', label: 'Dietary Guidelines', contentKey: 'guidelinesContent' },
  { key: 'portionGuide', label: 'Portion Size Guide', contentKey: 'portionGuideContent' },
  { key: 'groceryList', label: 'Grocery Shopping List', contentKey: 'groceryListContent' },
  { key: 'recipes', label: 'Healthy Recipe Ideas', contentKey: 'recipesContent' },
  { key: 'mealPrep', label: 'Meal Prep Tips', contentKey: 'mealPrepContent' },
  { key: 'exercise', label: 'Exercise Recommendations', contentKey: 'exerciseContent' },
  { key: 'lifestyleCoaching', label: 'Lifestyle & Habit Coaching', contentKey: 'lifestyleCoachingContent' },
]

export function buildPdf(input: PdfInput): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    const doc = new PDFDocument({ size: 'A4', margin: MARGIN })
    doc.on('data', (c: Buffer) => chunks.push(c))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)

    drawHeader(doc, input)
    drawWatermark(doc)
    drawClient(doc, input)
    drawMatrix(doc, input)
    drawFeatures(doc, input)
    drawDirectives(doc, input)
    doc.end()
  })
}

function drawHeader(doc: PDFKit.PDFDocument, _input: PdfInput) {
  doc.rect(0, 0, PAGE_WIDTH, 100).fill(COLORS.band)

  // DN Logo
  try {
    doc.image(LOGO_PATH, MARGIN, 16, { width: 68, height: 68 })
  } catch {
    // Fallback if logo file not found
  }

  // Title text (right of logo)
  doc
    .fillColor('#ffffff')
    .font('Helvetica-Bold')
    .fontSize(20)
    .text('Diet & NutriPlus', MARGIN + 80, 24, { width: CONTENT - 80 })
  doc
    .fillColor('#a7f3d0')
    .font('Helvetica')
    .fontSize(10)
    .text('Personalised 7-Day Meal Plan', MARGIN + 80, 50, { width: CONTENT - 80 })

  // Date only (no Plan ID or italic statement)
  doc
    .fillColor('#8fe3c0')
    .fontSize(8)
    .text(`Issued ${new Date().toLocaleDateString('en-GB')}`, MARGIN + 80, 68, {
      width: CONTENT - 80,
    })
  doc.y = 120
}

export function derivePlanPurpose(medicalConditions: string[]): string {
  if (!medicalConditions.length) return 'General wellness and healthy eating'

  const purposes: string[] = []

  for (const condition of medicalConditions) {
    switch (condition) {
      case 'Weight loss':
        purposes.push('Weight management')
        break
      case 'Weight gain':
        purposes.push('Healthy weight gain')
        break
      case 'Prediabetes':
      case 'Type 2 Diabetes':
        purposes.push('Blood sugar management')
        break
      case 'High Cholesterol':
        purposes.push('Cholesterol management')
        break
      case 'Hypertension':
        purposes.push('Blood pressure management')
        break
      case 'PCOS':
        purposes.push('Hormonal balance support')
        break
      case 'Gout':
        purposes.push('Uric acid reduction')
        break
      case 'GERD':
        purposes.push('Digestive comfort')
        break
      case 'Chronic Kidney Disease':
        purposes.push('Kidney-friendly nutrition')
        break
      case 'Anemia':
        purposes.push('Iron-rich nutrition')
        break
      case 'Hypothyroidism':
        purposes.push('Thyroid support')
        break
      default:
        purposes.push('Therapeutic dietary intervention')
    }
  }

  return [...new Set(purposes)].join(', ')
}

function drawWatermark(doc: PDFKit.PDFDocument) {
  try {
    doc.save()
    doc.opacity(0.06)
    doc.image(LOGO_PATH, PAGE_WIDTH / 2 - 120, PAGE_HEIGHT / 2 - 120, { width: 240, height: 240 })
    doc.restore()
  } catch {
    // Fallback if logo file not found
  }
}

function drawClient(doc: PDFKit.PDFDocument, input: PdfInput) {
  doc
    .fillColor(COLORS.ink)
    .font('Helvetica-Bold')
    .fontSize(14)
    .text(input.client.fullName)
  doc
    .fillColor(COLORS.muted)
    .font('Helvetica')
    .fontSize(9)
    .text(input.client.email, { width: CONTENT })

  doc.moveDown(0.4)
  doc.fillColor(COLORS.primary).font('Helvetica-Bold').fontSize(10)
  doc.text('Clinical summary')
  doc.moveDown(0.2)

  // Clinical summary as a table
  const colWidths = [CONTENT * 0.35, CONTENT * 0.65]
  let y = doc.y

  const rows: { label: string; value: string }[] = [
    { label: 'Body Mass Index', value: `${input.client.calculated_bmi}` },
    { label: 'Age', value: `${input.client.calculated_age} years` },
    {
      label: 'Medical conditions',
      value: input.assessment.medicalConditions.length
        ? input.assessment.medicalConditions.join(', ')
        : 'None',
    },
    {
      label: 'Allergies',
      value: input.assessment.allergies.length ? input.assessment.allergies.join(', ') : 'None',
    },
  ]

  if (input.assessment.preferredProteins.length) {
    rows.push({ label: 'Preferred proteins', value: input.assessment.preferredProteins.join(', ') })
  }

  if (input.planPurpose) {
    rows.push({ label: 'Plan purpose', value: input.planPurpose })
  }

  for (const row of rows) {
    // Label column
    doc.rect(MARGIN, y, colWidths[0], 20).fill(COLORS.cell)
    doc
      .fillColor(COLORS.ink)
      .font('Helvetica-Bold')
      .fontSize(8)
      .text(row.label, MARGIN + 6, y + 6, { width: colWidths[0] - 12 })

    // Value column
    doc.rect(MARGIN + colWidths[0], y, colWidths[1], 20).fill('#ffffff')
    doc
      .fillColor(COLORS.ink)
      .font('Helvetica')
      .fontSize(8)
      .text(row.value, MARGIN + colWidths[0] + 6, y + 6, { width: colWidths[1] - 12 })

    y += 20
  }

  // Draw table borders
  doc
    .moveTo(MARGIN, doc.y - rows.length * 20)
    .lineTo(MARGIN + CONTENT, doc.y - rows.length * 20)
    .lineTo(MARGIN + CONTENT, doc.y)
    .lineTo(MARGIN, doc.y)
    .lineTo(MARGIN, doc.y - rows.length * 20)
    .strokeColor(COLORS.line)
    .lineWidth(0.5)
    .stroke()

  // Vertical line between columns
  doc
    .moveTo(MARGIN + colWidths[0], doc.y - rows.length * 20)
    .lineTo(MARGIN + colWidths[0], doc.y)
    .stroke()

  // Horizontal lines between rows
  for (let i = 1; i < rows.length; i++) {
    doc
      .moveTo(MARGIN, doc.y - (rows.length - i) * 20)
      .lineTo(MARGIN + CONTENT, doc.y - (rows.length - i) * 20)
      .stroke()
  }

  if (input.calories && input.calories.bmr && input.calories.tdee) {
    doc.moveDown(0.6)
    doc.fillColor(COLORS.primary).font('Helvetica-Bold').fontSize(10)
    doc.text('Calorie estimate')
    doc.moveDown(0.2)
    doc.fillColor(COLORS.ink).font('Helvetica').fontSize(9)
    doc.text(`BMR: ${input.calories.bmr} kcal/day  ·  TDEE (est.): ${input.calories.tdee} kcal/day`)
    if (input.calories.recommendation) {
      doc.text(`Recommendation: ${input.calories.recommendation}`)
    }
  }

  doc.moveDown(0.6)
}

function drawMatrix(doc: PDFKit.PDFDocument, input: PdfInput) {
  if (doc.y > PAGE_HEIGHT - 280) {
    doc.addPage()
    drawWatermark(doc)
  }

  const headWidth = 64
  const tableWidth = CONTENT - headWidth
  const colWidths = DAY_KEYS.map(() => tableWidth / DAY_KEYS.length)
  const rowHeight = 50

  doc.fillColor(COLORS.primary).font('Helvetica-Bold').fontSize(11)
  doc.text('Meal matrix', MARGIN, doc.y)
  doc.moveDown(0.3)

  let y = doc.y

  // Header row
  doc.rect(MARGIN + headWidth, y, tableWidth, 20).fill(COLORS.cell)
  DAY_KEYS.forEach((day, i) => {
    doc
      .fillColor(COLORS.primary)
      .font('Helvetica-Bold')
      .fontSize(8)
      .text(DAY_LABELS[i], MARGIN + headWidth + i * colWidths[i] + 2, y + 6, {
        width: colWidths[i] - 4,
        align: 'center',
      })
  })
  y += 20

  const schedule = input.schedule ?? {}

  for (let m = 0; m < MEAL_TYPES.length; m++) {
    const mealLabel = MEAL_LABELS[m]

    // Meal label cell
    doc.rect(MARGIN, y, headWidth, rowHeight).fill(COLORS.primary)
    doc
      .fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(8)
      .text(mealLabel, MARGIN + 4, y + rowHeight / 2 - 5, {
        width: headWidth - 8,
        align: 'center',
        lineBreak: false,
      })

    // Day cells
    for (let d = 0; d < DAY_KEYS.length; d++) {
      const day = DAY_KEYS[d]
      const meal = MEAL_TYPES[m]
      const cellX = MARGIN + headWidth + d * colWidths[d]
      const text = schedule[day]?.[meal] ?? ''

      // Cell background
      doc.rect(cellX, y, colWidths[d], rowHeight).fill('#ffffff')
      // Cell border
      doc.rect(cellX, y, colWidths[d], rowHeight).strokeColor(COLORS.line).lineWidth(0.5).stroke()

      if (text) {
        doc
          .fillColor(COLORS.ink)
          .font('Helvetica')
          .fontSize(7.5)
          .text(text, cellX + 4, y + 8, {
            width: colWidths[d] - 8,
            height: rowHeight - 16,
            lineBreak: true,
          })
      }
    }
    y += rowHeight
  }

  doc.y = y + 16
}

function drawFeatures(doc: PDFKit.PDFDocument, input: PdfInput) {
  const features = input.features as Record<string, unknown> | undefined
  if (!features) return

  for (const section of FEATURE_SECTIONS) {
    if (!features[section.key]) continue
    const content = features[section.contentKey] as string
    if (!content) continue

    if (doc.y > PAGE_HEIGHT - 120) {
      doc.addPage()
      drawWatermark(doc)
    }

    doc.fillColor(COLORS.primary).font('Helvetica-Bold').fontSize(11)
    doc.text(section.label, MARGIN, doc.y)
    doc.moveDown(0.2)
    doc.fillColor(COLORS.ink).font('Helvetica').fontSize(9)
    doc.text(content, MARGIN, doc.y, { width: CONTENT, lineGap: 2 })
    doc.moveDown(0.6)
  }
}

function drawDirectives(doc: PDFKit.PDFDocument, input: PdfInput) {
  if (doc.y > PAGE_HEIGHT - 160) {
    doc.addPage()
    drawWatermark(doc)
  }

  doc.fillColor(COLORS.primary).font('Helvetica-Bold').fontSize(11)
  doc.text('Clinical directives', MARGIN, doc.y)
  doc.moveDown(0.3)

  const list = [...new Set([...input.constraints, ...input.directives])]
  doc.font('Helvetica').fontSize(9)
  for (const item of list) {
    doc.fillColor(COLORS.ink).text(`•  ${item}`, MARGIN, doc.y, { width: CONTENT - 8 })
    doc.moveDown(0.2)
  }

  doc.moveDown(1)
  doc
    .font('Helvetica-Oblique')
    .fontSize(8)
    .fillColor(COLORS.muted)
    .text(
      'This plan is generated from your clinical assessment and reviewed by a licensed dietitian. Always consult your physician regarding medication, supplements, and medical conditions.',
      { width: CONTENT },
    )
}

async function uploadToS3(key: string, body: Buffer): Promise<string> {
  const { S3Client, PutObjectCommand, GetObjectCommand } = await import('@aws-sdk/client-s3')
  const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner')
  const s3 = new S3Client({
    region: env.aws.region,
    credentials: {
      accessKeyId: env.aws.accessKeyId,
      secretAccessKey: env.aws.secretAccessKey,
    },
  })
  await s3.send(
    new PutObjectCommand({
      Bucket: env.aws.s3Bucket,
      Key: key,
      Body: body,
      ContentType: 'application/pdf',
      CacheControl: 'no-store',
    }),
  )
  return getSignedUrl(s3, new GetObjectCommand({ Bucket: env.aws.s3Bucket, Key: key }), {
    expiresIn: env.aws.deliveryTtlDays * 86400,
  })
}

async function sendDeliveryEmail(to: string, fullName: string, pdfUrl: string): Promise<void> {
  const { SESClient, SendEmailCommand } = await import('@aws-sdk/client-ses')
  const ses = new SESClient({
    region: env.aws.region,
    credentials: {
      accessKeyId: env.aws.accessKeyId,
      secretAccessKey: env.aws.secretAccessKey,
    },
  })
  await ses.send(
    new SendEmailCommand({
      Source: env.aws.sesSource,
      Destination: { ToAddresses: [to] },
      Message: {
        Subject: { Data: 'Your personalised meal plan is ready' },
        Body: {
          Html: {
            Data: [
              `<p>Hi ${fullName},</p>`,
              '<p>Your personalised 7-day meal plan is ready.</p>',
              `<p>Download it here: <a href="${pdfUrl}">Open my plan</a></p>`,
              '<p>The link expires in 7 days.</p>',
              '<p>— Diet &amp; NutriPlus clinical team</p>',
            ].join(''),
          },
        },
      },
    }),
  )
}

export async function storePdf(pdf: Buffer, key: string, clientEmail: string, fullName: string) {
  if (!hasAws) {
    return { pdfUrl: '' }
  }
  const pdfUrl = await uploadToS3(key, pdf)
  if (env.aws.sesSource) {
    await sendDeliveryEmail(clientEmail, fullName, pdfUrl)
  }
  return { pdfUrl }
}
