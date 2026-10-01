import QRCode from 'qrcode'
import { z } from 'zod'
import { Router } from 'express'
import { ClinicianModel } from '../models/Clinician.js'
import { signToken } from '../lib/jwt.js'
import { verifyTotp, createTotp } from '../lib/totp.js'
import { hasMongo } from '../config/env.js'
import { requireAuth } from '../middleware/auth.js'

const loginSchema = z.object({
  code: z.string().length(6, 'Code must be 6 digits').regex(/^\d+$/, 'Code must be digits'),
})

const regenerateSchema = z.object({
  code: z.string().length(6).regex(/^\d+$/),
})

export const authRouter = Router()

// POST /api/auth/2fa/setup — generate TOTP secret and return QR code (unauthenticated, first-time setup)
authRouter.post('/2fa/setup', async (req, res, next) => {
  try {
    if (!hasMongo) {
      res.status(503).json({ error: 'Setup requires a database connection.' })
      return
    }

    const clinician = await ClinicianModel.findOne()
    if (!clinician) {
      res.status(404).json({ error: 'No clinician account found. Run the seed script first.' })
      return
    }

    // Never clobber a configured authenticator from the unauthenticated setup
    // endpoint — that would lock the admin out (and hand the account to anyone
    // who visits /admin/setup).
    if (clinician.totpSecret) {
      res.status(409).json({
        error: 'Authenticator already configured. Sign in at /admin, or use Regenerate in Settings.',
      })
      return
    }

    // Generate QR first so a QR failure cannot persist a secret nobody has.
    const { secret, uri } = createTotp(clinician.email)
    const qrDataUrl = await QRCode.toDataURL(uri, { width: 256, margin: 2 })

    clinician.totpSecret = secret
    clinician.pendingTotpSecret = null
    await clinician.save()

    res.json({ qrDataUrl, secret })
  } catch (err) {
    next(err)
  }
})

// GET /api/auth/2fa/check — check if TOTP is already configured (unauthenticated)
authRouter.get('/2fa/check', async (_req, res, next) => {
  try {
    if (!hasMongo) {
      res.json({ configured: false })
      return
    }
    const clinician = await ClinicianModel.findOne()
    res.json({ configured: Boolean(clinician?.totpSecret) })
  } catch (err) {
    next(err)
  }
})

// POST /api/auth/login — TOTP-only login
authRouter.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message })
      return
    }

    if (!hasMongo) {
      res.status(401).json({ error: 'TOTP login requires a database connection.' })
      return
    }

    const clinician = await ClinicianModel.findOne()
    if (!clinician || !clinician.totpSecret) {
      res.status(401).json({ error: 'Authenticator not configured. Go to /admin/setup first.' })
      return
    }

    const valid = verifyTotp(clinician.totpSecret, parsed.data.code)
    if (!valid) {
      res.status(401).json({ error: 'Invalid or expired code. Check your authenticator app.' })
      return
    }

    res.json({
      token: signToken({
        sub: clinician._id.toString(),
        email: clinician.email,
        name: clinician.name,
      }),
    })
  } catch (err) {
    next(err)
  }
})

// POST /api/auth/2fa/regenerate — start rotating the TOTP secret (requires
// current code). The new secret is stored as PENDING only: the active secret
// (and the admin's existing authenticator) keeps working until the new code is
// confirmed, so refreshing or closing the page before scanning cannot lock
// the admin out.
authRouter.post('/2fa/regenerate', requireAuth, async (req, res, next) => {
  try {
    const parsed = regenerateSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid code format' })
      return
    }

    const clinician = await ClinicianModel.findById(req.clinician!.sub)
    if (!clinician || !clinician.totpSecret) {
      res.status(404).json({ error: 'Clinician not found or TOTP not set up' })
      return
    }

    const valid = verifyTotp(clinician.totpSecret, parsed.data.code)
    if (!valid) {
      res.status(401).json({ error: 'Invalid code' })
      return
    }

    const { secret, uri } = createTotp(clinician.email)
    const qrDataUrl = await QRCode.toDataURL(uri, { width: 256, margin: 2 })

    clinician.pendingTotpSecret = secret
    await clinician.save()

    res.json({ uri, secret, qrDataUrl })
  } catch (err) {
    next(err)
  }
})

// POST /api/auth/2fa/regenerate/confirm — activate the pending secret once a
// code generated from the NEW authenticator is presented.
authRouter.post('/2fa/regenerate/confirm', requireAuth, async (req, res, next) => {
  try {
    const parsed = regenerateSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid code format' })
      return
    }

    const clinician = await ClinicianModel.findById(req.clinician!.sub)
    if (!clinician || !clinician.pendingTotpSecret) {
      res.status(404).json({ error: 'No pending authenticator. Run Regenerate first.' })
      return
    }

    const valid = verifyTotp(clinician.pendingTotpSecret, parsed.data.code)
    if (!valid) {
      res.status(401).json({ error: 'Invalid code' })
      return
    }

    clinician.totpSecret = clinician.pendingTotpSecret
    clinician.pendingTotpSecret = null
    await clinician.save()

    res.json({ ok: true })
  } catch (err) {
    next(err)
  }
})

// POST /api/auth/2fa/disable — disable TOTP (requires current code)
authRouter.post('/2fa/disable', requireAuth, async (req, res, next) => {
  try {
    const parsed = regenerateSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid code format' })
      return
    }

    const clinician = await ClinicianModel.findById(req.clinician!.sub)
    if (!clinician || !clinician.totpSecret) {
      res.status(404).json({ error: 'Clinician not found or TOTP not set up' })
      return
    }

    const valid = verifyTotp(clinician.totpSecret, parsed.data.code)
    if (!valid) {
      res.status(401).json({ error: 'Invalid code' })
      return
    }

    clinician.totpSecret = null
    clinician.pendingTotpSecret = null
    await clinician.save()

    res.json({ ok: true })
  } catch (err) {
    next(err)
  }
})

// GET /api/auth/2fa/status — check if TOTP is configured
authRouter.get('/2fa/status', requireAuth, async (req, res, next) => {
  try {
    const clinician = await ClinicianModel.findById(req.clinician!.sub)
    if (!clinician) {
      res.status(404).json({ error: 'Clinician not found' })
      return
    }
    res.json({ enabled: Boolean(clinician.totpSecret) })
  } catch (err) {
    next(err)
  }
})

// GET /api/auth/me — current clinician info
authRouter.get('/me', async (req, res, next) => {
  try {
    if (!hasMongo) {
      res.json({ email: 'clinician@dietnutriplus.com', name: 'Seeded Clinician', role: 'dietitian' })
      return
    }
    const auth = req.headers.authorization ?? ''
    const [, token] = auth.split(' ')
    const { verifyToken } = await import('../lib/jwt.js')
    const payload = verifyToken(token ?? '')
    const clinician = await ClinicianModel.findById(payload.sub)
    if (!clinician) {
      res.status(404).json({ error: 'Clinician not found' })
      return
    }
    res.json({ email: clinician.email, name: clinician.name, role: clinician.role })
  } catch (err) {
    next(err)
  }
})
