import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { Router } from 'express'
import { ClinicianModel } from '../models/Clinician.js'
import { signToken } from '../lib/jwt.js'
import { env, hasMongo } from '../config/env.js'

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
})

export const authRouter = Router()

authRouter.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message })
      return
    }
    const { username, password } = parsed.data
    const usernameLower = username.toLowerCase().trim()

    // Seeded fallback so the demo keeps working without a database.
    if (!hasMongo) {
      if (usernameLower === env.clinicianUsername && password === env.clinicianPassword) {
        res.json({
          token: signToken({
            sub: 'seeded-clinician',
            email: env.clinicianEmail,
            name: 'Seeded Clinician',
          }),
        })
        return
      }
      res.status(401).json({ error: 'Invalid credentials' })
      return
    }

    const clinician = await ClinicianModel.findOne({ username: usernameLower })
    if (!clinician || !(await bcrypt.compare(password, clinician.passwordHash))) {
      res.status(401).json({ error: 'Invalid credentials' })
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

authRouter.get('/me', async (req, res, next) => {
  try {
    if (!hasMongo) {
      res.json({ email: env.clinicianEmail, name: 'Seeded Clinician', role: 'dietitian' })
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
    res.json({ username: clinician.username, email: clinician.email, name: clinician.name, role: clinician.role })
  } catch (err) {
    next(err)
  }
})
