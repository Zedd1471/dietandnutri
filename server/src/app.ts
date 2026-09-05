import express, { type ErrorRequestHandler, type Request } from 'express'
import cors from 'cors'
import mongoose from 'mongoose'
import { authRouter } from './routes/auth.js'
import { paymentsRouter } from './routes/payments.js'
import { assessmentsRouter } from './routes/assessments.js'
import { adminRouter } from './routes/admin.js'
import { pdfRouter } from './routes/pdf.js'
import { followUpRouter } from './routes/followup.js'
import { storeRouter, adminStoreRouter } from './routes/store.js'
import { rateLimit } from './middleware/rateLimit.js'
import { requestLogger, sanitizeBody } from './middleware/logging.js'
import { securityHeaders } from './middleware/security.js'

export function createApp() {
  const app = express()

  app.use(cors())
  app.use(securityHeaders)
  app.use(requestLogger)
  app.use(sanitizeBody)

  // Rate limit sensitive endpoints.
  app.use('/api/auth', rateLimit({ windowMs: 15 * 60_000, max: 20, key: 'auth' }))
  app.use('/api/payments', rateLimit({ windowMs: 15 * 60_000, max: 30, key: 'payments' }))
  app.use('/api/assessments', rateLimit({ windowMs: 15 * 60_000, max: 30, key: 'assessments' }))
  app.use('/api/store', rateLimit({ windowMs: 15 * 60_000, max: 60, key: 'store' }))

  // Raw body for Paystack webhook signature verification.
  // Must be registered BEFORE express.json() — the JSON parser would
  // otherwise consume the stream and leave nothing for signature checks.
  app.use(
    '/api/payments/webhook',
    express.raw({ type: 'application/json' }),
    (req, _res, next) => {
      const raw = (req as Request & { rawBody?: Buffer }).rawBody
      ;(req as unknown as { rawBody?: string }).rawBody = raw?.toString('utf8') ?? ''
      next()
    },
  )

  app.use(express.json({ limit: '2mb' }))

  app.use('/api/auth', authRouter)
  app.use('/api/payments', paymentsRouter)
  app.use('/api/assessments', assessmentsRouter)
  app.use('/api/admin', adminRouter)
  app.use('/api/admin', followUpRouter)
  app.use('/api/store', storeRouter)
  app.use('/api/admin', adminStoreRouter)
  app.use('/api', pdfRouter)

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, mongo: mongoose.connection.readyState === 1 })
  })

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' })
  })

  const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    console.error('[api]', err)
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal server error' })
  }
  app.use(errorHandler)

  return app
}
