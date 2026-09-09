import path from 'node:path'
import { fileURLToPath } from 'node:url'
import PDFDocument from 'pdfkit'
import { env, hasAws } from '../config/env.js'

const LOGO_BASE64 = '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'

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
  primary: '#1a8a5c',
  accent: '#0d9488',
  band: '#d4edda',
  cell: '#d4edda',
  line: '#b8dcc5',
  paper: '#f5faf7',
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
    // bufferPages lets us go back and add to a page (via switchToPage)
    // after its real content has already been drawn. PDFKit is
    // painter's-model / append-only: whatever is drawn later sits on top
    // of whatever came before, with no way to draw "behind" existing
    // content. Drawing the watermark up front (as before) meant every
    // opaque white cell fill drawn afterward painted straight over it —
    // the watermark was still in the PDF, just fully hidden underneath
    // the tables. Stamping it last, per page, at the end fixes that.
    const doc = new PDFDocument({ size: 'A4', margin: MARGIN, bufferPages: true })
    doc.on('data', (c: Buffer) => chunks.push(c))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)

    drawPageBackground(doc)
    drawHeader(doc, input)
    drawClient(doc, input)
    drawMatrix(doc, input)
    drawFeatures(doc, input)
    drawDirectives(doc, input)

    const { count } = doc.bufferedPageRange()
    for (let i = 0; i < count; i++) {
      doc.switchToPage(i)
      drawWatermark(doc)
    }

    doc.end()
  })
}

function drawPageBackground(doc: PDFKit.PDFDocument) {
  doc.rect(0, 0, PAGE_WIDTH, PAGE_HEIGHT).fill(COLORS.paper)
}

function drawWatermark(doc: PDFKit.PDFDocument) {
  try {
    const logoBuffer = Buffer.from(LOGO_BASE64, 'base64')
    doc.save()
    doc.opacity(0.12)
    doc.image(logoBuffer, PAGE_WIDTH / 2 - 120, PAGE_HEIGHT / 2 - 120, { width: 240, height: 240 })
    doc.restore()
  } catch {
    // Fallback if logo fails to load
  }
}

function drawHeader(doc: PDFKit.PDFDocument, input: PdfInput) {
  doc.rect(0, 0, PAGE_WIDTH, 100).fill(COLORS.band)

  try {
    const logoBuffer = Buffer.from(LOGO_BASE64, 'base64')
    doc.image(logoBuffer, MARGIN, 16, { width: 68, height: 68 })
  } catch {
    // Fallback if logo fails to load
  }

  // Client name — clamped to one line so a long name can never wrap into
  // the email/subtitle lines beneath it.
  doc
    .fillColor('#0a3d2e')
    .font('Helvetica-Bold')
    .fontSize(18)
    .text(input.client.fullName, MARGIN + 80, 20, {
      width: CONTENT - 80,
      height: 20,
      lineBreak: false,
      ellipsis: true,
    })

  doc
    .fillColor('#2d6a4f')
    .font('Helvetica')
    .fontSize(9)
    .text(input.client.email, MARGIN + 80, 40, {
      width: CONTENT - 80,
      height: 12,
      lineBreak: false,
      ellipsis: true,
    })

  doc
    .fillColor('#1a8a5c')
    .font('Helvetica')
    .fontSize(10)
    .text('Personalised 7-Day Meal Plan', MARGIN + 80, 55, { width: CONTENT - 80 })

  doc
    .fillColor('#40916c')
    .fontSize(8)
    .text(`Issued ${new Date().toLocaleDateString('en-GB')}`, MARGIN + 80, 72, {
      width: CONTENT - 80,
    })

  doc.x = MARGIN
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

/**
 * Clinical summary table.
 *
 * Row heights are measured from the actual value text (via
 * doc.heightOfString) instead of a fixed 20px, and each cell's border is
 * drawn immediately after that cell — not reconstructed afterwards from
 * doc.y. This avoids the previous bug where the outer border/divider lines
 * were computed from `doc.y - rows.length * 20`, which drifted out of sync
 * with the table because `doc.y` was being overwritten by each `.text()`
 * call inside the loop.
 */
function drawClient(doc: PDFKit.PDFDocument, input: PdfInput) {
  doc.moveDown(0.4)
  doc.fillColor(COLORS.primary).font('Helvetica-Bold').fontSize(10)
  doc.text('Clinical summary', MARGIN, doc.y)
  doc.moveDown(0.2)

  const colWidths: [number, number] = [CONTENT * 0.35, CONTENT * 0.65]
  const padX = 6
  const padY = 6
  const minRowHeight = 20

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

  if (doc.y > PAGE_HEIGHT - 160) {
    doc.addPage()
    drawPageBackground(doc)
  }

  let y = doc.y

  for (const row of rows) {
    doc.font('Helvetica').fontSize(8)
    const valueHeight = doc.heightOfString(row.value, { width: colWidths[1] - padX * 2 })
    const rowHeight = Math.max(minRowHeight, valueHeight + padY * 2)

    if (y + rowHeight > PAGE_HEIGHT - MARGIN) {
      doc.addPage()
      drawPageBackground(doc)
      y = MARGIN
    }

    // Label cell
    doc.rect(MARGIN, y, colWidths[0], rowHeight).fill(COLORS.cell)
    doc
      .fillColor(COLORS.ink)
      .font('Helvetica-Bold')
      .fontSize(8)
      .text(row.label, MARGIN + padX, y + padY, { width: colWidths[0] - padX * 2 })

    // Value cell
    doc.rect(MARGIN + colWidths[0], y, colWidths[1], rowHeight).fill('#ffffff')
    doc
      .fillColor(COLORS.ink)
      .font('Helvetica')
      .fontSize(8)
      .text(row.value, MARGIN + colWidths[0] + padX, y + padY, { width: colWidths[1] - padX * 2 })

    // Borders drawn against this row's own known height — no dependence
    // on doc.y after the fact.
    doc.rect(MARGIN, y, colWidths[0], rowHeight).strokeColor(COLORS.line).lineWidth(0.5).stroke()
    doc
      .rect(MARGIN + colWidths[0], y, colWidths[1], rowHeight)
      .strokeColor(COLORS.line)
      .lineWidth(0.5)
      .stroke()

    y += rowHeight
  }

  doc.x = MARGIN
  doc.y = y

  if (input.calories && input.calories.bmr && input.calories.tdee) {
    doc.moveDown(0.6)
    doc.fillColor(COLORS.primary).font('Helvetica-Bold').fontSize(10)
    doc.text('Calorie estimate', MARGIN, doc.y)
    doc.moveDown(0.2)
    doc.fillColor(COLORS.ink).font('Helvetica').fontSize(9)
    doc.text(`BMR: ${input.calories.bmr} kcal/day  ·  TDEE (est.): ${input.calories.tdee} kcal/day`, MARGIN, doc.y)
    if (input.calories.recommendation) {
      doc.text(`Recommendation: ${input.calories.recommendation}`, MARGIN, doc.y)
    }
  }

  doc.moveDown(1.2)
}

/**
 * 7-day × meal-type matrix.
 *
 * Each row's height is now the max of `minRowHeight` and the tallest cell
 * in that row (measured per-day via heightOfString), so a long meal
 * description no longer bleeds into the row below. Mid-table pagination
 * is guarded row-by-row, and the day header repeats on a new page.
 */
function drawMatrix(doc: PDFKit.PDFDocument, input: PdfInput) {
  if (doc.y > PAGE_HEIGHT - 200) {
    doc.addPage()
    drawPageBackground(doc)
  }

  const headWidth = 64
  const tableWidth = CONTENT - headWidth
  const colWidth = tableWidth / DAY_KEYS.length
  const minRowHeight = 50
  const pad = 4

  let y = doc.y

  const drawDayHeader = (headerY: number) => {
    doc.rect(MARGIN + headWidth, headerY, tableWidth, 20).fill(COLORS.cell)
    DAY_KEYS.forEach((_day, i) => {
      doc
        .fillColor(COLORS.primary)
        .font('Helvetica-Bold')
        .fontSize(8)
        .text(DAY_LABELS[i], MARGIN + headWidth + i * colWidth + 2, headerY + 6, {
          width: colWidth - 4,
          align: 'center',
        })
    })
    return headerY + 20
  }

  y = drawDayHeader(y)

  const schedule = input.schedule ?? {}

  for (let m = 0; m < MEAL_TYPES.length; m++) {
    const meal = MEAL_TYPES[m]
    const mealLabel = MEAL_LABELS[m]

    doc.font('Helvetica').fontSize(7.5)
    let rowHeight = minRowHeight
    for (const day of DAY_KEYS) {
      const text = schedule[day]?.[meal] ?? ''
      if (!text) continue
      const h = doc.heightOfString(text, { width: colWidth - pad * 2 }) + pad * 2
      rowHeight = Math.max(rowHeight, h)
    }

    if (y + rowHeight > PAGE_HEIGHT - MARGIN) {
      doc.addPage()
      drawPageBackground(doc)
      y = drawDayHeader(MARGIN)
    }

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
      const cellX = MARGIN + headWidth + d * colWidth
      const text = schedule[day]?.[meal] ?? ''

      doc.rect(cellX, y, colWidth, rowHeight).fill('#ffffff')
      doc.rect(cellX, y, colWidth, rowHeight).strokeColor(COLORS.line).lineWidth(0.5).stroke()

      if (text) {
        doc
          .fillColor(COLORS.ink)
          .font('Helvetica')
          .fontSize(7.5)
          .text(text, cellX + pad, y + pad, { width: colWidth - pad * 2 })
      }
    }
    y += rowHeight
  }

  doc.x = MARGIN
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
      drawPageBackground(doc)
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
    drawPageBackground(doc)
  }

  doc.fillColor(COLORS.primary).font('Helvetica-Bold').fontSize(11)
  doc.text('Clinical directives', MARGIN, doc.y)
  doc.moveDown(0.3)

  const list = [...new Set([...input.constraints, ...input.directives])]
  doc.font('Helvetica').fontSize(9)
  for (const item of list) {
    if (doc.y > PAGE_HEIGHT - MARGIN - 20) {
      doc.addPage()
      drawPageBackground(doc)
    }
    doc.fillColor(COLORS.ink).text(`•  ${item}`, MARGIN, doc.y, { width: CONTENT - 8 })
    doc.moveDown(0.2)
  }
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