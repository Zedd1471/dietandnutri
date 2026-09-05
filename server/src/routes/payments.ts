import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { ClientModel } from '../models/Client.js'
import { OrderModel } from '../models/Order.js'
import { TransactionModel } from '../models/Transaction.js'
import { paystackInitialize, paystackVerify, verifyWebhookSignature } from '../services/paystack.js'
import { notifyClinician, planPurchaseEmail, storeOrderEmail } from '../services/notify.js'
import { getCallbackUrl } from '../lib/callback.js'
import { env, hasMongo, hasPaystack } from '../config/env.js'

const initializeSchema = z.object({
  email: z.string().email(),
  fullName: z.string().min(1).optional(),
  phone: z.string().optional(),
  plan: z.enum(['essential', 'plus', 'clinical']),
})

const verifySchema = z.object({
  reference: z.string().min(1),
})

export const paymentsRouter = Router()

paymentsRouter.post('/initialize', async (req, res, next) => {
  try {
    if (!hasMongo || !hasPaystack) {
      res.status(503).json({
        error: 'Payments are not configured on the server (MONGODB_URI / PAYSTACK_SECRET).',
      })
      return
    }
    const parsed = initializeSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message })
      return
    }
    const { email, fullName, phone, plan } = parsed.data
    const planDef = { essential: 80000, plus: 100000, clinical: 150000 }[plan]
    const reference = `PSK-${randomUUID().slice(0, 16).toUpperCase()}`
    const clientId = `c-${randomUUID().slice(0, 12)}`

    const init = await paystackInitialize({
      email,
      amount: planDef,
      reference,
      callbackUrl: getCallbackUrl(req),
      metadata: { clientId, plan },
    })

    if (!init.status || !init.data) {
      res.status(502).json({ error: init.message || 'Paystack could not initialize the transaction.' })
      return
    }

    await ClientModel.updateOne(
      { email: email.toLowerCase() },
      {
        $set: {
          clientId,
          email: email.toLowerCase(),
          fullName: fullName ?? email.split('@')[0],
          phone: phone ?? '',
          planTier: plan,
          paystackReference: reference,
        },
      },
      { upsert: true },
    )

    await TransactionModel.create({
      transactionId: `txn-${randomUUID().slice(0, 12)}`,
      reference,
      clientId,
      planTier: plan,
      amount: planDef,
      currency: 'NGN',
      status: 'pending',
    })

    res.json({
      authorization_url: init.data.authorization_url,
      reference,
      clientId,
    })
  } catch (err) {
    next(err)
  }
})

paymentsRouter.post('/verify', async (req, res, next) => {
  try {
    if (!hasMongo || !hasPaystack) {
      res.status(503).json({
        error: 'Payments are not configured on the server (MONGODB_URI / PAYSTACK_SECRET).',
      })
      return
    }
    const parsed = verifySchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message })
      return
    }
    const { reference } = parsed.data

    const verification = await paystackVerify(reference)
    const data = verification.data
    if (!verification.status || !data) {
      res.status(502).json({ error: verification.message || 'Verification failed.' })
      return
    }

    const status = data.status === 'success' ? 'success' : 'failed'
    const existing = await TransactionModel.findOne({ reference })

    if (!existing) {
      res.status(404).json({ error: 'Transaction not found for this reference.' })
      return
    }
    const wasPending = existing.status === 'pending'

    const transaction = await TransactionModel.findOneAndUpdate(
      { reference },
      {
        status,
        paidAt: data.paid_at ? new Date(data.paid_at) : undefined,
        channel: data.channel ?? undefined,
      },
      { new: true },
    )

    if (status === 'success') {
      await ClientModel.updateOne(
        { clientId: existing.clientId },
        { $set: { paystackReference: reference } },
      )
      // Notify once — only on the pending → success transition.
      if (wasPending && transaction) {
        const client = await ClientModel.findOne({ clientId: existing.clientId }).lean()
        const { subject, html } = planPurchaseEmail({
          customerName: client?.fullName ?? 'Customer',
          customerEmail: client?.email ?? '',
          customerPhone: client?.phone ?? '',
          plan: transaction.planTier ?? 'plan',
          amount: transaction.amount ?? 0,
          reference,
        })
        await notifyClinician(subject, html)
      }
    }

    res.json({ reference, status, clientId: existing.clientId, plan: existing.planTier })
  } catch (err) {
    next(err)
  }
})

paymentsRouter.post('/webhook', async (req, res, next) => {
  try {
    const signature = req.headers['x-paystack-signature']
    const raw = (req as unknown as { rawBody?: string }).rawBody ?? ''
    if (typeof signature !== 'string' || !verifyWebhookSignature(raw, signature)) {
      res.status(400).json({ error: 'Invalid signature' })
      return
    }
    const event = req.body as { event?: string; data?: { reference?: string; channel?: string } }
    if (event.event === 'charge.success' && event.data?.reference) {
      const reference = event.data.reference
      // Filters include status so notifications fire exactly once per payment.
      const txRes = await TransactionModel.updateOne(
        { reference, status: 'pending' },
        { $set: { status: 'success', paidAt: new Date() } },
      )
      // Store orders live in OrderModel — without this they stay pending
      // when the customer doesn't return to the site after paying.
      const ordRes = await OrderModel.updateOne(
        { paymentReference: reference, status: 'pending' },
        { $set: { status: 'paid', channel: event.data.channel } },
      )
      if (txRes.modifiedCount > 0) {
        const transaction = await TransactionModel.findOne({ reference }).lean()
        const client = transaction
          ? await ClientModel.findOne({ clientId: transaction.clientId }).lean()
          : null
        if (transaction) {
          const { subject, html } = planPurchaseEmail({
            customerName: client?.fullName ?? 'Customer',
            customerEmail: client?.email ?? '',
            customerPhone: client?.phone ?? '',
            plan: transaction.planTier ?? 'plan',
            amount: transaction.amount ?? 0,
            reference,
          })
          await notifyClinician(subject, html)
        }
      }
      if (ordRes.modifiedCount > 0) {
        const order = await OrderModel.findOne({ paymentReference: reference }).lean()
        if (order) {
          const { subject, html } = storeOrderEmail({
            orderId: order.orderId,
            items: order.items.map((i) => ({ name: i.name, quantity: i.quantity, salePrice: i.salePrice })),
            total: order.total,
            customerName: order.customerName,
            customerEmail: order.customerEmail,
            customerPhone: order.customerPhone ?? '',
            customerAddress: order.customerAddress,
            reference,
          })
          await notifyClinician(subject, html)
        }
      }
    }
    res.json({ received: true })
  } catch (err) {
    next(err)
  }
})
