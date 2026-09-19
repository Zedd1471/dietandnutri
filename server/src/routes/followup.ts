import { Router } from 'express'
import { z } from 'zod'
import { ClientModel } from '../models/Client.js'
import { AssessmentModel } from '../models/Assessment.js'
import { PlanModel } from '../models/Plan.js'
import { requireAuth } from '../middleware/auth.js'
import { hasMongo } from '../config/env.js'
import { clientReminderEmail, sendToClient, notificationsConfigured } from '../services/notify.js'

const reminderSchema = z.object({
  clientId: z.string().min(1),
  email: z.string().email(),
  fullName: z.string().min(1),
})

function followUpDaysForTier(tier: string): number {
  if (tier === 'plus' || tier === 'clinical') return 28
  return 14
}

export const followUpRouter = Router()
followUpRouter.use(requireAuth)

followUpRouter.get('/follow-ups', async (_req, res, next) => {
  try {
    if (!hasMongo) {
      res.status(503).json({ error: 'Database not configured.' })
      return
    }

    const clients = await ClientModel.find().lean()
    const clientIds = clients.map((c) => c.clientId)

    const [assessments, plans] = await Promise.all([
      AssessmentModel.find({ clientId: { $in: clientIds } }).lean(),
      PlanModel.find({ clientId: { $in: clientIds } }).lean(),
    ])
    const assessByClient = new Map(assessments.map((a) => [a.clientId, a]))
    const planByClient = new Map(plans.map((p) => [p.clientId, p]))

    const followUps = clients
      .filter((c) => assessByClient.get(c.clientId)?.completed)
      .map((c) => {
        const assessment = assessByClient.get(c.clientId)!
        const plan = planByClient.get(c.clientId)

        // The plan start date: prefer the plan record, fall back to the assessment date.
        const planDate = plan?.updatedAt ?? plan?.createdAt ?? assessment.updatedAt ?? assessment.createdAt ?? new Date()
        const tier = c.planTier ?? 'essential'
        const followUpDays = followUpDaysForTier(tier)

        const nextFollowUp = new Date(planDate)
        nextFollowUp.setDate(nextFollowUp.getDate() + followUpDays)
        const diff = Math.ceil((nextFollowUp.getTime() - Date.now()) / 86400000)

        let status: 'upcoming' | 'due' | 'overdue' = 'upcoming'
        if (diff < 0) status = 'overdue'
        else if (diff <= 3) status = 'due'

        return {
          clientId: c.clientId,
          fullName: c.fullName,
          email: c.email,
          planTier: tier,
          planDate: planDate.toISOString(),
          nextFollowUp: nextFollowUp.toISOString(),
          daysUntilFollowUp: diff,
          status,
        }
      })
      .sort((a, b) => a.daysUntilFollowUp - b.daysUntilFollowUp)

    res.json({ followUps })
  } catch (err) {
    next(err)
  }
})

followUpRouter.post('/send-reminder', async (req, res, next) => {
  try {
    const parsed = reminderSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message })
      return
    }

    const { email, fullName, clientId } = parsed.data

    if (!notificationsConfigured()) {
      res.status(503).json({ error: 'Email is not configured. Set SMTP_USER and SMTP_APP_PASSWORD.' })
      return
    }

    // Look up the client's plan tier for the email
    let tier = 'essential'
    if (hasMongo) {
      const client = await ClientModel.findOne({ clientId }).lean()
      if (client?.planTier) tier = client.planTier
    }

    const { subject, html } = clientReminderEmail({ clientName: fullName, clientEmail: email, tier })
    const sent = await sendToClient(email, subject, html)

    if (sent) {
      res.json({ success: true, message: `Reminder sent to ${fullName} (${email})` })
    } else {
      res.status(500).json({ error: 'Failed to send email. Check SMTP configuration.' })
    }
  } catch (err) {
    next(err)
  }
})
