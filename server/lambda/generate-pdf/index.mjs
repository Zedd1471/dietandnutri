import PDFDocument from 'pdfkit'

const DAY_KEYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const MEAL_TYPES = ['breakfast', 'lunch', 'dinner']
const MEAL_LABELS = ['Breakfast', 'Lunch', 'Dinner']

const COLORS = {
  ink: '#0d241b',
  muted: '#56705f',
  primary: '#0e6b4c',
  band: '#0a3d2e',
  cell: '#e5f2ea',
  line: '#cfe3d7',
}
const PAGE_WIDTH = 595.28
const PAGE_HEIGHT = 841.89
const MARGIN = 48
const CONTENT = PAGE_WIDTH - MARGIN * 2

function buildPdf(input) {
  return new Promise((resolve, reject) => {
    const chunks = []
    const doc = new PDFDocument({ size: 'A4', margin: MARGIN })
    doc.on('data', (c) => chunks.push(c))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)

    // Header
    doc.rect(0, 0, PAGE_WIDTH, 118).fill(COLORS.band)
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(22).text('Diet & NutriPlus', MARGIN, 28, { width: CONTENT })
    doc.fillColor('#a7f3d0').font('Helvetica').fontSize(11).text('Personalised 7-Day Meal Plan', MARGIN, 58, { width: CONTENT })
    doc.fillColor('#8fe3c0').fontSize(9).text(`Plan ${input.planId}  ·  Issued ${new Date().toLocaleDateString('en-GB')}`, MARGIN, 86, { width: CONTENT })

    // Client + clinical summary
    doc.y = 148
    doc.fillColor(COLORS.ink).font('Helvetica-Bold').fontSize(15).text(input.client.fullName)
    doc.fillColor(COLORS.muted).font('Helvetica').fontSize(10).text(input.client.email, { width: CONTENT })
    doc.font('Helvetica-Bold').fontSize(11).fillColor(COLORS.primary).text('Clinical summary', { width: CONTENT })
    doc.fillColor(COLORS.ink).font('Helvetica').fontSize(10)
    doc.text(`Body Mass Index: ${input.client.calculated_bmi}`)
    doc.text(`Medical conditions: ${input.assessment.medicalConditions.length ? input.assessment.medicalConditions.join(', ') : 'None'}`)
    doc.text(`Allergies: ${input.assessment.allergies.length ? input.assessment.allergies.join(', ') : 'None'}`)
    if (input.assessment.preferredProteins?.length) doc.text(`Preferred proteins: ${input.assessment.preferredProteins.join(', ')}`)
    doc.moveDown(0.6)

    // Meal matrix
    if (doc.y > PAGE_HEIGHT - 260) doc.addPage()
    const headWidth = 62
    const tableWidth = CONTENT - headWidth
    const colWidths = DAY_KEYS.map(() => tableWidth / DAY_KEYS.length)
    let y = doc.y
    doc.fillColor(COLORS.primary).font('Helvetica-Bold').fontSize(12).text('Meal matrix', MARGIN, y)
    y = doc.y + 8

    doc.rect(MARGIN + headWidth, y, tableWidth, 22).fill(COLORS.cell)
    DAY_KEYS.forEach((day, i) => {
      doc.fillColor(COLORS.primary).font('Helvetica-Bold').fontSize(9)
        .text(DAY_LABELS[i], MARGIN + headWidth + i * colWidths[i], y + 6, { width: colWidths[i], align: 'center' })
    })
    y += 22

    const schedule = input.schedule ?? {}
    for (let m = 0; m < MEAL_TYPES.length; m++) {
      const rowHeight = 46
      const meal = MEAL_TYPES[m]
      doc.rect(MARGIN, y, headWidth, rowHeight).fill(COLORS.primary)
      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(9)
        .text(MEAL_LABELS[m], MARGIN, y + rowHeight / 2 - 5, { width: headWidth, align: 'center', lineBreak: false })
      for (let d = 0; d < DAY_KEYS.length; d++) {
        const cellX = MARGIN + headWidth + d * colWidths[d]
        const text = schedule[DAY_KEYS[d]]?.[meal] ?? ''
        doc.rect(cellX, y, colWidths[d], rowHeight).strokeColor(COLORS.line).lineWidth(0.5).stroke()
        if (text) {
          doc.fillColor(COLORS.ink).font('Helvetica').fontSize(8)
            .text(text, cellX + 4, y + 6, { width: colWidths[d] - 8, height: rowHeight - 12, lineBreak: true })
        }
      }
      y += rowHeight
    }
    doc.moveDown(0.8)

    // Directives
    if (doc.y > PAGE_HEIGHT - 180) doc.addPage()
    doc.fillColor(COLORS.primary).font('Helvetica-Bold').fontSize(12).text('Clinical directives', MARGIN, doc.y)
    doc.moveDown(0.2)
    const list = [...new Set([...(input.constraints ?? []), ...(input.directives ?? [])])]
    doc.font('Helvetica').fontSize(10)
    for (const item of list) {
      doc.fillColor(COLORS.ink).text(`•  ${item}`, MARGIN, doc.y, { width: CONTENT - 8 })
      doc.moveDown(0.25)
    }
    doc.moveDown(1.2)
    doc.font('Helvetica-Oblique').fontSize(8.5).fillColor(COLORS.muted)
      .text('This plan is generated from your clinical assessment and reviewed by a licensed dietitian. Always consult your physician regarding medication, supplements, and medical conditions.', { width: CONTENT })

    doc.end()
  })
}

export async function handler(event) {
  try {
    const body = typeof event.body === 'string' ? JSON.parse(event.body) : (event.body ?? {})
    const pdf = await buildPdf(body)

    const bucket = process.env.S3_BUCKET
    const prefix = process.env.S3_PDF_PREFIX ?? 'plans'
    const region = process.env.AWS_REGION
    const key = `${prefix}/${body.planId}.pdf`

    const { S3Client, PutObjectCommand, GetObjectCommand } = await import('@aws-sdk/client-s3')
    const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner')

    const s3 = new S3Client({ region })
    await s3.send(new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: pdf,
      ContentType: 'application/pdf',
      CacheControl: 'no-store',
    }))
    const ttlDays = Number(process.env.DELIVERY_TTL_DAYS ?? 7)
    const pdfUrl = await getSignedUrl(s3, new GetObjectCommand({ Bucket: bucket, Key: key }), {
      expiresIn: ttlDays * 86400,
    })

    const source = process.env.SES_SOURCE_EMAIL
    if (source) {
      const { SESClient, SendEmailCommand } = await import('@aws-sdk/client-ses')
      const ses = new SESClient({ region })
      await ses.send(new SendEmailCommand({
        Source: source,
        Destination: { ToAddresses: [body.client.email] },
        Message: {
          Subject: { Data: 'Your personalised meal plan is ready' },
          Body: {
            Html: {
              Data: `<p>Hi ${body.client.fullName},</p><p>Your personalised 7-day meal plan is ready.</p><p>Download it here: <a href="${pdfUrl}">Open my plan</a></p><p>The link expires in ${ttlDays} days.</p><p>— Diet &amp; NutriPlus clinical team</p>`,
            },
          },
        },
      }))
    }

    return { statusCode: 200, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pdfUrl }) }
  } catch (err) {
    console.error('[generate-pdf]', err)
    return { statusCode: 500, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ error: err.message }) }
  }
}
