import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { ClientModel } from '../models/Client.js'
import { OrderModel } from '../models/Order.js'
import { TransactionModel } from '../models/Transaction.js'
import { paystackInitialize, paystackVerify, verifyWebhookSignature } from '../services/paystack.js'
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

const opayInitializeSchema = z.object({
  email: z.string().email(),
  fullName: z.string().min(1).optional(),
  phone: z.string().optional(),
  plan: z.enum(['essential', 'plus', 'clinical']),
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
      callbackUrl: env.paystackCallbackUrl,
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

paymentsRouter.post('/initialize-opay', async (req, res, next) => {
  try {
    if (!hasMongo) {
      res.status(503).json({
        error: 'Database not configured (MONGODB_URI).',
      })
      return
    }
    const parsed = opayInitializeSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message })
      return
    }
    const { email, fullName, phone, plan } = parsed.data
    const planDef = { essential: 25000, plus: 45000, clinical: 80000 }[plan]
    const reference = `OPAY-${randomUUID().slice(0, 16).toUpperCase()}`
    const clientId = `c-${randomUUID().slice(0, 12)}`

    // OPay sandbox redirect URL
    const opayRedirectUrl = `https://sandboxcashier.opaycheckout.com/cashier?reference=${reference}&amount=${planDef}&currency=NGN&productId=${env.opayMerchantId}`

    await ClientModel.updateOne(
      { email: email.toLowerCase() },
      {
        $set: {
          clientId,
          email: email.toLowerCase(),
          fullName: fullName ?? email.split('@')[0],
          phone: phone ?? '',
          planTier: plan,
          opayReference: reference,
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
      channel: 'opay',
    })

    res.json({
      authorization_url: opayRedirectUrl,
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
    const transaction = await TransactionModel.findOneAndUpdate(
      { reference },
      {
        status,
        paidAt: data.paid_at ? new Date(data.paid_at) : undefined,
        channel: data.channel ?? undefined,
      },
      { new: true },
    )

    if (!transaction) {
      res.status(404).json({ error: 'Transaction not found for this reference.' })
      return
    }

    if (status === 'success') {
      await ClientModel.updateOne(
        { clientId: transaction.clientId },
        { $set: { paystackReference: reference } },
      )
    }

    res.json({ reference, status, clientId: transaction.clientId, plan: transaction.planTier })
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
      await TransactionModel.updateOne(
        { reference: event.data.reference },
        { $set: { status: 'success', paidAt: new Date() } },
      )
      // Store orders live in OrderModel — without this they stay pending
      // when the customer doesn't return to the site after paying.
      await OrderModel.updateOne(
        { paymentReference: event.data.reference },
        { $set: { status: 'paid', channel: event.data.channel } },
      )
    }
    res.json({ received: true })
  } catch (err) {
    next(err)
  }
})
