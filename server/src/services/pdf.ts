import PDFDocument from 'pdfkit'
import { env, hasAws } from '../config/env.js'

const LOGO_BASE64 = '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'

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
  isPreview?: boolean
}

// PDFKit's built-in Helvetica uses WinAnsiEncoding (Windows-1252).
// Any Unicode character outside WinAnsi gets its code point truncated to 1 byte,
// and control characters < 0x10 (like \t = 0x09) encode as a single hex digit,
// shifting subsequent nibbles into gibberish. Sanitize all dynamic text first.
const WINANSI_EXTRA = new Set([
  0x20ac, 0x201a, 0x0192, 0x201e, 0x2026, 0x2020, 0x2021, 0x02c6, 0x2030, 0x0160,
  0x2039, 0x0152, 0x017d, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2013, 0x2014,
  0x02dc, 0x2122, 0x0161, 0x203a, 0x0153, 0x017e, 0x0178,
])

const CHAR_REPLACEMENTS: Record<string, string> = {
  '\u20a6': 'NGN ', // ₦
  '\u2192': '->',   // →
  '\u2190': '<-',   // ←
  '\u2194': '<->',  // ↔
  '\u21d2': '=>',   // ⇒
  '\u2264': '<=',   // ≤
  '\u2265': '>=',   // ≥
  '\u2248': '~',    // ≈
  '\u2260': '!=',   // ≠
  '\u2212': '-',    // −
  '\u2012': '-',    // ‒
  '\u2015': '-',    // ―
  '\u2032': "'",    // ′
  '\u2033': '"',    // ″
  '\u2153': '1/3',  // ⅓
  '\u2154': '2/3',  // ⅔
  '\u2155': '1/5',  // ⅕
  '\u2156': '2/5',  // ⅖
  '\u2157': '3/5',  // ⅗
  '\u2158': '4/5',  // ⅘
  '\u2159': '1/6',  // ⅙
  '\u215a': '5/6',  // ⅚
  '\u215b': '1/8',  // ⅛
  '\u215c': '3/8',  // ⅜
  '\u215d': '5/8',  // ⅝
  '\u215e': '7/8',  // ⅞
  '\u25aa': '-',    // ▪
  '\u25b8': '-',    // ▸
  '\u25ba': '-',    // ►
  '\u25cf': '•',    // ●
  '\u25cb': '-',    // ○
  '\u2713': '[x]',  // ✓
  '\u2714': '[x]',  // ✔
  '\u2705': '[x]',  // ✅
  '\u27a4': '->',   // ➤
  '\u00a0': ' ',    // NBSP
  '\u2009': ' ',    // thin space
  '\u202f': ' ',    // narrow NBSP
}

function isWinAnsiCode(code: number): boolean {
  if (code === 0x0a) return true
  if (code >= 0x20 && code <= 0x7e) return true
  if (code >= 0xa0 && code <= 0xff) return true
  return WINANSI_EXTRA.has(code)
}

export function sanitizePdfText(raw: string): string {
  if (!raw) return ''
  const normalized = raw
    .replace(/\r\n?/g, '\n')
    // Word bulleted lists pasted as plain text often start with "o\t" or "\uf0b7\t".
    // PDFKit's StandardFont encodes 0x09 (\t) as single-digit hex "9", shifting
    // every subsequent nibble in the PDF stream into gibberish — strip all tabs.
    .replace(/^([ \t]*)[o\u2022\u25cb\u25aa\uf0b7\uf0a7]\t+/gm, '$1•  ')
    .replace(/\t+/g, '  ')
    .replace(/[\u200b-\u200d\ufeff\u00ad]/g, '')

  let out = ''
  for (const ch of normalized) {
    if (ch in CHAR_REPLACEMENTS) {
      out += CHAR_REPLACEMENTS[ch]
      continue
    }
    const code = ch.codePointAt(0) ?? 0
    if (isWinAnsiCode(code)) {
      out += ch
      continue
    }
    // Strip combining marks (e.g. Yoruba/Igbo diacritics ọ -> o, ẹ -> e, ṣ -> s)
    const stripped = ch.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    for (const s of stripped) {
      const sc = s.codePointAt(0) ?? 0
      if (isWinAnsiCode(sc)) out += s
    }
  }
  return out
}

const COLORS = {
  ink: '#111827',
  body: '#27323F',
  muted: '#64748B',
  faint: '#94A3B8',
  brand: '#14532D',
  accent: '#1A7F5A',
  surface: '#F6F9F7',
  surfaceAlt: '#F0F5F2',
  hairline: '#E2E8E4',
  ruleStrong: '#CBD7D0',
  white: '#FFFFFF',
  amberBg: '#FEF3C7',
  amberBorder: '#D97706',
  amberInk: '#92400E',
}

const DAY_KEYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const
const DAY_FULL_LABELS: Record<(typeof DAY_KEYS)[number], string> = {
  monday: 'MONDAY',
  tuesday: 'TUESDAY',
  wednesday: 'WEDNESDAY',
  thursday: 'THURSDAY',
  friday: 'FRIDAY',
  saturday: 'SATURDAY',
  sunday: 'SUNDAY',
}
const MEAL_ROWS: readonly [
  readonly { key: 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'fruit' | 'tea'; label: string }[],
  readonly { key: 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'fruit' | 'tea'; label: string }[],
] = [
  [
    { key: 'breakfast', label: 'BREAKFAST' },
    { key: 'lunch', label: 'LUNCH' },
    { key: 'dinner', label: 'DINNER' },
  ],
  [
    { key: 'snack', label: 'SNACK' },
    { key: 'fruit', label: 'FRUIT' },
    { key: 'tea', label: 'TEA' },
  ],
]

const PAGE_WIDTH = 595.28
const PAGE_HEIGHT = 841.89
const MARGIN_X = 46
const MARGIN_TOP = 44
const FOOTER_RESERVE = 54
const CONTENT = PAGE_WIDTH - MARGIN_X * 2
const BOTTOM_LIMIT = PAGE_HEIGHT - FOOTER_RESERVE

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
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: MARGIN_TOP, bottom: FOOTER_RESERVE, left: MARGIN_X, right: MARGIN_X },
      bufferPages: true,
    })
    doc.on('data', (c: Buffer) => chunks.push(c))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)

    drawTopBar(doc)
    drawHeader(doc, input)
    drawClientSummary(doc, input)
    drawSchedule(doc, input)
    drawFeatures(doc, input)
    drawDirectives(doc, input)

    const { count } = doc.bufferedPageRange()
    for (let i = 0; i < count; i++) {
      doc.switchToPage(i)
      if (i > 0) drawTopBar(doc)
      drawFooter(doc, input, i + 1, count)
    }

    doc.end()
  })
}

function addCleanPage(doc: PDFKit.PDFDocument) {
  doc.addPage()
  doc.x = MARGIN_X
  doc.y = MARGIN_TOP
}

function ensureSpace(doc: PDFKit.PDFDocument, needed: number) {
  if (doc.y + needed > BOTTOM_LIMIT) {
    addCleanPage(doc)
  }
}

function drawTopBar(doc: PDFKit.PDFDocument) {
  doc.save()
  doc.rect(0, 0, PAGE_WIDTH, 4).fill(COLORS.brand)
  doc.restore()
}

function drawFooter(doc: PDFKit.PDFDocument, input: PdfInput, pageNum: number, totalPages: number) {
  const lineY = PAGE_HEIGHT - 38
  const prevBottom = doc.page.margins.bottom
  doc.save()
  // Prevent PDFKit from auto-adding blank pages when drawing below the content margin.
  doc.page.margins.bottom = 0
  doc
    .moveTo(MARGIN_X, lineY)
    .lineTo(PAGE_WIDTH - MARGIN_X, lineY)
    .strokeColor(COLORS.hairline)
    .lineWidth(0.6)
    .stroke()

  const leftText = input.isPreview
    ? 'Diet & NutriPlus  ·  Draft Preview (Not Final)'
    : 'Diet & NutriPlus  ·  Personalised Clinical Nutrition Plan'

  doc
    .fillColor(COLORS.muted)
    .font('Helvetica')
    .fontSize(7.5)
    .text(leftText, MARGIN_X, lineY + 10, { width: CONTENT * 0.72, lineBreak: false })

  doc
    .fillColor(COLORS.muted)
    .font('Helvetica')
    .fontSize(7.5)
    .text(`Page ${pageNum} of ${totalPages}`, MARGIN_X + CONTENT * 0.72, lineY + 10, {
      width: CONTENT * 0.28,
      align: 'right',
      lineBreak: false,
    })
  doc.page.margins.bottom = prevBottom
  doc.restore()
}

function drawSectionHeading(doc: PDFKit.PDFDocument, title: string, subtitle?: string) {
  ensureSpace(doc, subtitle ? 44 : 30)
  const y = doc.y
  doc
    .fillColor(COLORS.brand)
    .font('Helvetica-Bold')
    .fontSize(11)
    .text(title, MARGIN_X, y, { width: CONTENT })

  const barY = doc.y + 3
  doc.rect(MARGIN_X, barY, 26, 1.8).fill(COLORS.accent)
  doc.y = barY + 8

  if (subtitle) {
    doc
      .fillColor(COLORS.muted)
      .font('Helvetica')
      .fontSize(8)
      .text(subtitle, MARGIN_X, doc.y, { width: CONTENT })
    doc.y += 6
  }
  doc.x = MARGIN_X
}

function drawHeader(doc: PDFKit.PDFDocument, input: PdfInput) {
  const topY = 26

  try {
    const logoBuffer = Buffer.from(LOGO_BASE64, 'base64')
    doc.image(logoBuffer, MARGIN_X, topY, { width: 46, height: 46 })
  } catch {
    // Fallback if logo fails to load
  }

  const textX = MARGIN_X + 58
  const rightColW = 128
  const titleW = CONTENT - 58 - rightColW - 10

  // Brand eyebrow
  doc
    .fillColor(COLORS.accent)
    .font('Helvetica-Bold')
    .fontSize(7.5)
    .text('DIET & NUTRIPLUS  ·  CLINICAL NUTRITION', textX, topY + 2, {
      width: titleW,
      characterSpacing: 1.1,
      lineBreak: false,
    })

  // Client name
  doc
    .fillColor(COLORS.ink)
    .font('Helvetica-Bold')
    .fontSize(19)
    .text(sanitizePdfText(input.client.fullName), textX, topY + 14, {
      width: titleW,
      height: 24,
      lineBreak: false,
      ellipsis: true,
    })

  // Subtitle + email
  const subLine = `${input.isPreview ? '7-Day Meal Plan (Draft)' : 'Personalised 7-Day Meal Plan'}  ·  ${sanitizePdfText(input.client.email)}`
  doc
    .fillColor(COLORS.muted)
    .font('Helvetica')
    .fontSize(8.5)
    .text(subLine, textX, topY + 38, {
      width: titleW + 40,
      height: 12,
      lineBreak: false,
      ellipsis: true,
    })

  // Right column: Date or Draft badge
  const rightX = PAGE_WIDTH - MARGIN_X - rightColW
  if (input.isPreview) {
    const badgeW = 94
    const badgeH = 20
    const badgeX = PAGE_WIDTH - MARGIN_X - badgeW
    doc.save()
    doc.roundedRect(badgeX, topY + 2, badgeW, badgeH, 10).fill(COLORS.amberBg)
    doc
      .roundedRect(badgeX, topY + 2, badgeW, badgeH, 10)
      .strokeColor(COLORS.amberBorder)
      .lineWidth(0.75)
      .stroke()
    doc
      .fillColor(COLORS.amberInk)
      .font('Helvetica-Bold')
      .fontSize(7.5)
      .text('DRAFT PREVIEW', badgeX, topY + 8, {
        width: badgeW,
        align: 'center',
        lineBreak: false,
      })
    doc.restore()

    doc
      .fillColor(COLORS.muted)
      .font('Helvetica')
      .fontSize(7.5)
      .text(new Date().toLocaleDateString('en-GB'), rightX, topY + 28, {
        width: rightColW,
        align: 'right',
        lineBreak: false,
      })
  } else {
    doc
      .fillColor(COLORS.muted)
      .font('Helvetica-Bold')
      .fontSize(6.8)
      .text('ISSUED', rightX, topY + 6, {
        width: rightColW,
        align: 'right',
        characterSpacing: 0.8,
        lineBreak: false,
      })
    doc
      .fillColor(COLORS.ink)
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text(new Date().toLocaleDateString('en-GB'), rightX, topY + 17, {
        width: rightColW,
        align: 'right',
        lineBreak: false,
      })
  }

  // Clean horizontal divider
  const ruleY = topY + 60
  doc
    .moveTo(MARGIN_X, ruleY)
    .lineTo(PAGE_WIDTH - MARGIN_X, ruleY)
    .strokeColor(COLORS.ruleStrong)
    .lineWidth(0.8)
    .stroke()

  doc.x = MARGIN_X
  doc.y = ruleY + 16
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

function drawClientSummary(doc: PDFKit.PDFDocument, input: PdfInput) {
  const hasCalories = Boolean(input.calories && input.calories.bmr && input.calories.tdee)
  const ageText = input.client.calculated_age > 0 ? `${input.client.calculated_age} yrs` : 'Not provided'
  const purposeText = sanitizePdfText(input.planPurpose || 'General wellness')

  const metrics: { label: string; value: string }[] = [
    { label: 'BMI', value: `${input.client.calculated_bmi}` },
    { label: 'AGE', value: ageText },
  ]
  if (hasCalories && input.calories?.bmr && input.calories?.tdee) {
    metrics.push({ label: 'BMR', value: `${input.calories.bmr} kcal` })
    metrics.push({ label: 'EST. TDEE', value: `${input.calories.tdee} kcal` })
  }

  const details: { label: string; value: string }[] = [
    { label: 'Plan Purpose', value: purposeText },
    {
      label: 'Medical Conditions',
      value: sanitizePdfText(
        input.assessment.medicalConditions.length
          ? input.assessment.medicalConditions.join(', ')
          : 'None reported',
      ),
    },
    {
      label: 'Allergies',
      value: sanitizePdfText(
        input.assessment.allergies.length ? input.assessment.allergies.join(', ') : 'None reported',
      ),
    },
  ]
  if (input.assessment.preferredProteins.length) {
    details.push({
      label: 'Preferred Proteins',
      value: sanitizePdfText(input.assessment.preferredProteins.join(', ')),
    })
  }

  // Pre-measure card height so we draw one crisp rounded surface behind it
  const padX = 16
  const padY = 14
  const innerW = CONTENT - padX * 2
  const labelW = 112
  const valW = innerW - labelW - 8
  const metricBlockH = 34

  doc.font('Helvetica').fontSize(8.5)
  const detailHeights = details.map((d) =>
    Math.max(14, doc.heightOfString(d.value, { width: valW }) + 4),
  )
  const detailsTotalH = detailHeights.reduce((a, b) => a + b, 0)

  const recText =
    hasCalories && input.calories?.recommendation
      ? sanitizePdfText(input.calories.recommendation)
      : ''
  const recH = recText ? doc.heightOfString(recText, { width: innerW - 14 }) + 14 : 0

  const cardH = padY + metricBlockH + 10 + detailsTotalH + (recH ? recH + 6 : 0) + padY - 4

  ensureSpace(doc, cardH + 16)
  const cardY = doc.y

  // Subtle rounded summary container
  doc.save()
  doc.roundedRect(MARGIN_X, cardY, CONTENT, cardH, 8).fill(COLORS.surface)
  doc
    .roundedRect(MARGIN_X, cardY, CONTENT, cardH, 8)
    .strokeColor(COLORS.hairline)
    .lineWidth(0.6)
    .stroke()
  doc.restore()

  // Top metric strip
  const metricW = innerW / metrics.length
  let curY = cardY + padY
  metrics.forEach((m, idx) => {
    const mx = MARGIN_X + padX + idx * metricW
    if (idx > 0) {
      doc
        .moveTo(mx - 8, curY + 2)
        .lineTo(mx - 8, curY + 26)
        .strokeColor(COLORS.hairline)
        .lineWidth(0.6)
        .stroke()
    }
    doc
      .fillColor(COLORS.muted)
      .font('Helvetica-Bold')
      .fontSize(6.8)
      .text(m.label, mx, curY, { width: metricW - 12, characterSpacing: 0.7, lineBreak: false })
    doc
      .fillColor(COLORS.ink)
      .font('Helvetica-Bold')
      .fontSize(12.5)
      .text(m.value, mx, curY + 11, { width: metricW - 12, lineBreak: false })
  })

  // Hairline separator between metrics and clinical details
  curY += metricBlockH
  doc
    .moveTo(MARGIN_X + padX, curY)
    .lineTo(MARGIN_X + CONTENT - padX, curY)
    .strokeColor(COLORS.hairline)
    .lineWidth(0.6)
    .stroke()
  curY += 10

  // Key-value detail rows (clean, borderless)
  details.forEach((d, idx) => {
    doc
      .fillColor(COLORS.muted)
      .font('Helvetica-Bold')
      .fontSize(8)
      .text(d.label, MARGIN_X + padX, curY, { width: labelW })
    doc
      .fillColor(COLORS.ink)
      .font('Helvetica')
      .fontSize(8.5)
      .text(d.value, MARGIN_X + padX + labelW + 8, curY, { width: valW })
    curY += detailHeights[idx]
  })

  // Calorie recommendation accent callout inside summary card
  if (recText) {
    curY += 4
    const recTextH = doc.heightOfString(recText, { width: innerW - 14 })
    doc.rect(MARGIN_X + padX, curY + 1, 2.5, recTextH + 4).fill(COLORS.accent)
    doc
      .fillColor(COLORS.body)
      .font('Helvetica-Oblique')
      .fontSize(8.2)
      .text(recText, MARGIN_X + padX + 10, curY + 2, { width: innerW - 14 })
  }

  doc.x = MARGIN_X
  doc.y = cardY + cardH + 20
}

/**
 * Editorial 7-Day Meal Schedule.
 *
 * Renders each day as a spacious, clean 3-column × 2-row block (Breakfast,
 * Lunch, Dinner on row 1; Snack, Fruit, Tea on row 2) with hairline dividers
 * instead of cramped 7-column spreadsheet boxes. Never splits a day across
 * page boundaries.
 */
function drawSchedule(doc: PDFKit.PDFDocument, input: PdfInput) {
  drawSectionHeading(
    doc,
    '7-Day Meal Schedule',
    'Follow the daily meal structure below. Stay consistent with meal timing and hydration.',
  )

  const schedule = input.schedule ?? {}
  const colGap = 14
  const colW = (CONTENT - colGap * 2) / 3
  const headerH = 20

  for (const day of DAY_KEYS) {
    const dayData = schedule[day] ?? {}

    // Measure both rows of this day so the whole day stays intact on one page
    doc.font('Helvetica').fontSize(8.5)
    const rowHeights = MEAL_ROWS.map((row) => {
      let maxTextH = 12
      for (const slot of row) {
        const raw = sanitizePdfText(dayData[slot.key] ?? '').trim()
        const display = raw || (input.isPreview ? '—' : '')
        if (!display) continue
        const h = doc.heightOfString(display, { width: colW })
        if (h > maxTextH) maxTextH = h
      }
      return 11 + maxTextH + 8 // label + text + bottom breathing room
    })

    const dayTotalH = headerH + 8 + rowHeights[0] + 6 + rowHeights[1] + 10
    ensureSpace(doc, dayTotalH)

    const startY = doc.y

    // Soft day header strip (subtle left accent bar + light tint, no heavy dark green block)
    doc.save()
    doc.roundedRect(MARGIN_X, startY, CONTENT, headerH, 4).fill(COLORS.surfaceAlt)
    doc.rect(MARGIN_X, startY, 3, headerH).fill(COLORS.brand)
    doc.restore()

    doc
      .fillColor(COLORS.brand)
      .font('Helvetica-Bold')
      .fontSize(8.2)
      .text(DAY_FULL_LABELS[day], MARGIN_X + 12, startY + 6, {
        width: CONTENT - 20,
        characterSpacing: 1.0,
        lineBreak: false,
      })

    let rowY = startY + headerH + 8

    MEAL_ROWS.forEach((row, rowIdx) => {
      row.forEach((slot, colIdx) => {
        const cellX = MARGIN_X + colIdx * (colW + colGap)
        const raw = sanitizePdfText(dayData[slot.key] ?? '').trim()

        doc
          .fillColor(COLORS.muted)
          .font('Helvetica-Bold')
          .fontSize(6.6)
          .text(slot.label, cellX, rowY, {
            width: colW,
            characterSpacing: 0.6,
            lineBreak: false,
          })

        if (raw) {
          doc
            .fillColor(COLORS.ink)
            .font('Helvetica')
            .fontSize(8.5)
            .text(raw, cellX, rowY + 10, { width: colW, lineGap: 1.5 })
        } else {
          doc
            .fillColor(COLORS.faint)
            .font('Helvetica')
            .fontSize(8.5)
            .text('—', cellX, rowY + 10, { width: colW })
        }
      })

      rowY += rowHeights[rowIdx]

      if (rowIdx === 0) {
        doc
          .moveTo(MARGIN_X, rowY - 2)
          .lineTo(MARGIN_X + CONTENT, rowY - 2)
          .strokeColor(COLORS.hairline)
          .lineWidth(0.45)
          .stroke()
        rowY += 6
      }
    })

    doc.x = MARGIN_X
    doc.y = rowY + 8
  }

  doc.y += 6
}

function drawBulletOrParagraphBlock(doc: PDFKit.PDFDocument, rawContent: string) {
  const clean = sanitizePdfText(rawContent)
  const lines = clean.split('\n')

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line) {
      doc.y += 5
      continue
    }

    const bulletMatch = line.match(/^(?:•|-|\*)\s+(.*)$/)
    if (bulletMatch) {
      const itemText = bulletMatch[1].trim()
      if (!itemText) continue
      doc.font('Helvetica').fontSize(9)
      const h = doc.heightOfString(itemText, { width: CONTENT - 18, lineGap: 2.5 })
      ensureSpace(doc, h + 6)
      const y = doc.y
      doc.circle(MARGIN_X + 5, y + 4.5, 1.8).fill(COLORS.accent)
      doc
        .fillColor(COLORS.body)
        .font('Helvetica')
        .fontSize(9)
        .text(itemText, MARGIN_X + 16, y, { width: CONTENT - 18, lineGap: 2.5 })
      doc.y += 4
    } else {
      doc.font('Helvetica').fontSize(9)
      const h = doc.heightOfString(line, { width: CONTENT, lineGap: 2.5 })
      ensureSpace(doc, h + 6)
      doc
        .fillColor(COLORS.body)
        .font('Helvetica')
        .fontSize(9)
        .text(line, MARGIN_X, doc.y, { width: CONTENT, lineGap: 2.5 })
      doc.y += 4
    }
  }
}

function drawFeatures(doc: PDFKit.PDFDocument, input: PdfInput) {
  const features = input.features as Record<string, unknown> | undefined
  if (!features) return

  for (const section of FEATURE_SECTIONS) {
    if (!features[section.key]) continue
    const content = features[section.contentKey] as string
    if (!content?.trim()) continue

    ensureSpace(doc, 72)
    drawSectionHeading(doc, section.label)
    drawBulletOrParagraphBlock(doc, content)
    doc.y += 14
  }
}

function drawDirectives(doc: PDFKit.PDFDocument, input: PdfInput) {
  const list = [...new Set([...input.constraints, ...input.directives])]
    .map((item) => sanitizePdfText(item).trim())
    .filter(Boolean)

  if (list.length === 0) return

  ensureSpace(doc, 80)
  drawSectionHeading(doc, 'Clinical Directives')

  doc.font('Helvetica').fontSize(9)
  for (const item of list) {
    const h = doc.heightOfString(item, { width: CONTENT - 18, lineGap: 2.5 })
    ensureSpace(doc, h + 6)
    const y = doc.y
    doc.circle(MARGIN_X + 5, y + 4.5, 1.8).fill(COLORS.brand)
    doc
      .fillColor(COLORS.body)
      .font('Helvetica')
      .fontSize(9)
      .text(item, MARGIN_X + 16, y, { width: CONTENT - 18, lineGap: 2.5 })
    doc.y += 4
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
