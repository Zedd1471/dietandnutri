import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { ProductModel } from '../models/Product.js'
import { CategoryModel } from '../models/Category.js'
import { OrderModel } from '../models/Order.js'
import { TransactionModel } from '../models/Transaction.js'
import { paystackInitialize, paystackVerify } from '../services/paystack.js'
import { getCallbackUrl } from '../lib/callback.js'
import { notifyClinician, storeOrderEmail } from '../services/notify.js'
import { hasMongo, hasPaystack } from '../config/env.js'
import { requireAuth } from '../middleware/auth.js'


async function activeCategoryNames(): Promise<string[]> {
  const cats = await CategoryModel.find({ active: true }).sort({ name: 1 }).lean()
  return cats.map((c) => c.name)
}

const createProductSchema = z.object({
  name: z.string().min(1),
  price: z.number().min(0),
  salePercent: z.number().int().min(0).max(99).default(0),
  discountLabel: z.string().trim().max(40).optional().default(''),
  image: z.string().min(1),
  category: z.string().min(1),
})

const updateProductSchema = createProductSchema.partial()

const bulkPromoSchema = z.object({
  category: z.string().trim().optional(),
  salePercent: z.number().int().min(0).max(99),
  discountLabel: z.string().trim().max(40).optional().default(''),
})

const initializeOrderSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
  phone: z.string().optional(),
  address: z.string().min(5, 'Delivery address is required.'),
  items: z.array(z.object({ productId: z.string(), quantity: z.number().min(1) })).min(1),
})

const verifyOrderSchema = z.object({
  reference: z.string().min(1),
})

export const storeRouter = Router()

// Mounted at /api/admin — public product/order routes live on storeRouter.
export const adminStoreRouter = Router()

// Public: list active products
storeRouter.get('/products', async (_req, res, next) => {
  try {
    if (!hasMongo) {
      res.json({ products: [] })
      return
    }
    const products = await ProductModel.find({ active: true }).sort({ createdAt: -1 }).lean()
    res.json({ products })
  } catch (err) {
    next(err)
  }
})

// Admin: create product
adminStoreRouter.post('/products', requireAuth, async (req, res, next) => {
  try {
    if (!hasMongo) {
      res.status(503).json({ error: 'Database not configured.' })
      return
    }
    const parsed = createProductSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message })
      return
    }
    const validCategories = await activeCategoryNames()
    if (!validCategories.includes(parsed.data.category.trim())) {
      res.status(400).json({ error: `Unknown category. Available: ${validCategories.join(', ') || 'none'}.` })
      return
    }
    const productId = `PROD-${randomUUID().slice(0, 12)}`
    const product = await ProductModel.create({
      productId,
      ...parsed.data,
      discountLabel: parsed.data.salePercent > 0 ? parsed.data.discountLabel : '',
      category: parsed.data.category.trim(),
    })
    res.json({ product })
  } catch (err) {
    next(err)
  }
})

// Admin: apply or clear a promo discount across all active products (or one category)
adminStoreRouter.put('/products/promo', requireAuth, async (req, res, next) => {
  try {
    if (!hasMongo) {
      res.status(503).json({ error: 'Database not configured.' })
      return
    }
    const parsed = bulkPromoSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message })
      return
    }
    const { category, salePercent, discountLabel } = parsed.data
    const filter: Record<string, unknown> = { active: true }
    if (category && category !== 'All') {
      filter.category = category
    }
    const result = await ProductModel.updateMany(filter, {
      $set: {
        salePercent,
        discountLabel: salePercent > 0 ? discountLabel : '',
      },
    })
    res.json({ ok: true, updated: result.modifiedCount, matched: result.matchedCount })
  } catch (err) {
    next(err)
  }
})

// Admin: update product
adminStoreRouter.put('/products/:id', requireAuth, async (req, res, next) => {
  try {
    if (!hasMongo) {
      res.status(503).json({ error: 'Database not configured.' })
      return
    }
    const parsed = updateProductSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message })
      return
    }
    if (parsed.data.category !== undefined) {
      const validCategories = await activeCategoryNames()
      if (!validCategories.includes(parsed.data.category.trim())) {
        res.status(400).json({ error: `Unknown category. Available: ${validCategories.join(', ') || 'none'}.` })
        return
      }
      parsed.data.category = parsed.data.category.trim()
    }
    if (parsed.data.salePercent === 0) {
      parsed.data.discountLabel = ''
    }
    const product = await ProductModel.findOneAndUpdate(
      { productId: req.params.id },
      { $set: parsed.data },
      { new: true },
    )
    if (!product) {
      res.status(404).json({ error: 'Product not found.' })
      return
    }
    res.json({ product })
  } catch (err) {
    next(err)
  }
})

// Admin: soft-delete product
adminStoreRouter.delete('/products/:id', requireAuth, async (req, res, next) => {
  try {
    if (!hasMongo) {
      res.status(503).json({ error: 'Database not configured.' })
      return
    }
    const product = await ProductModel.findOneAndUpdate(
      { productId: req.params.id },
      { $set: { active: false } },
      { new: true },
    )
    if (!product) {
      res.status(404).json({ error: 'Product not found.' })
      return
    }
    res.json({ ok: true })
  } catch (err) {
    next(err)
  }
})

// Admin: list orders (newest first)
adminStoreRouter.get('/orders', requireAuth, async (_req, res, next) => {
  try {
    if (!hasMongo) {
      res.status(503).json({ error: 'Database not configured.' })
      return
    }
    // Lazy sweep: drop stale pending orders past their 12h window
    // (backs up the TTL index for anything it hasn't collected yet).
    await OrderModel.deleteMany({ status: 'pending', expiresAt: { $lt: new Date() } })
    const orders = await OrderModel.find().sort({ createdAt: -1 }).lean()
    res.json({ orders })
  } catch (err) {
    next(err)
  }
})

// Admin: mark order fulfilled
adminStoreRouter.put('/orders/:id/fulfill', requireAuth, async (req, res, next) => {
  try {
    if (!hasMongo) {
      res.status(503).json({ error: 'Database not configured.' })
      return
    }
    const order = await OrderModel.findOneAndUpdate(
      { orderId: req.params.id },
      { $set: { status: 'fulfilled' } },
      { new: true },
    ).lean()
    if (!order) {
      res.status(404).json({ error: 'Order not found.' })
      return
    }
    res.json({ order })
  } catch (err) {
    next(err)
  }
})

// Admin: delete one order
adminStoreRouter.delete('/orders/:id', requireAuth, async (req, res, next) => {
  try {
    if (!hasMongo) {
      res.status(503).json({ error: 'Database not configured.' })
      return
    }
    const result = await OrderModel.deleteOne({ orderId: req.params.id })
    if (result.deletedCount === 0) {
      res.status(404).json({ error: 'Order not found.' })
      return
    }
    res.json({ ok: true, deleted: { orders: 1 } })
  } catch (err) {
    next(err)
  }
})

// Admin: clear all orders (requires confirm: "DELETE")
adminStoreRouter.delete('/orders', requireAuth, async (req, res, next) => {
  try {
    if (!hasMongo) {
      res.status(503).json({ error: 'Database not configured.' })
      return
    }
    const confirm = typeof req.body?.confirm === 'string' ? req.body.confirm : ''
    if (confirm !== 'DELETE') {
      res.status(400).json({ error: 'Send body { "confirm": "DELETE" } to clear all orders.' })
      return
    }
    const result = await OrderModel.deleteMany({})
    res.json({ ok: true, deleted: { orders: result.deletedCount } })
  } catch (err) {
    next(err)
  }
})

// Public: list active categories
storeRouter.get('/categories', async (_req, res, next) => {
  try {
    if (!hasMongo) {
      res.json({ categories: [] })
      return
    }
    res.json({ categories: await activeCategoryNames() })
  } catch (err) {
    next(err)
  }
})

// Admin: list categories with ids (for management)
adminStoreRouter.get('/categories', requireAuth, async (_req, res, next) => {
  try {
    if (!hasMongo) {
      res.status(503).json({ error: 'Database not configured.' })
      return
    }
    const categories = await CategoryModel.find({ active: true }).sort({ name: 1 }).lean()
    res.json({ categories })
  } catch (err) {
    next(err)
  }
})

// Admin: create category
adminStoreRouter.post('/categories', requireAuth, async (req, res, next) => {
  try {
    if (!hasMongo) {
      res.status(503).json({ error: 'Database not configured.' })
      return
    }
    const name = String(req.body?.name ?? '').trim()
    if (!name) {
      res.status(400).json({ error: 'Category name is required.' })
      return
    }
    const existing = await CategoryModel.findOne({ name }).collation({ locale: 'en', strength: 2 })
    if (existing) {
      if (!existing.active) {
        existing.active = true
        await existing.save()
        res.json({ category: existing })
        return
      }
      res.status(409).json({ error: 'Category already exists.' })
      return
    }
    const category = await CategoryModel.create({
      categoryId: `CAT-${randomUUID().slice(0, 12)}`,
      name,
      active: true,
    })
    res.json({ category })
  } catch (err) {
    next(err)
  }
})

// Admin: remove category (blocked while active products use it)
adminStoreRouter.delete('/categories/:id', requireAuth, async (req, res, next) => {
  try {
    if (!hasMongo) {
      res.status(503).json({ error: 'Database not configured.' })
      return
    }
    const category = await CategoryModel.findOne({ categoryId: req.params.id })
    if (!category || !category.active) {
      res.status(404).json({ error: 'Category not found.' })
      return
    }
    const inUse = await ProductModel.countDocuments({ category: category.name, active: true })
    if (inUse > 0) {
      res.status(409).json({
        error: `Cannot remove — ${inUse} active product${inUse === 1 ? '' : 's'} still use${inUse === 1 ? 's' : ''} this category. Move or remove them first.`,
      })
      return
    }
    category.active = false
    await category.save()
    res.json({ ok: true })
  } catch (err) {
    next(err)
  }
})

// Public: initialize order payment
storeRouter.post('/orders/initialize', async (req, res, next) => {
  try {
    if (!hasMongo || !hasPaystack) {
      res.status(503).json({
        error: 'Payments are not configured on the server (MONGODB_URI / PAYSTACK_SECRET).',
      })
      return
    }
    const parsed = initializeOrderSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message })
      return
    }
    const { email, name, phone, address, items } = parsed.data

    const productIds = items.map((i) => i.productId)
    const products = await ProductModel.find({ productId: { $in: productIds }, active: true }).lean()
    if (products.length !== items.length) {
      res.status(400).json({ error: 'One or more products are unavailable.' })
      return
    }

    const productMap = new Map(products.map((p) => [p.productId, p]))
    let total = 0
    const orderItems = items.map((item) => {
      const product = productMap.get(item.productId)!
      const salePrice = Math.round(product.price * (1 - product.salePercent / 100))
      total += salePrice * item.quantity
      return {
        productId: product.productId,
        name: product.name,
        quantity: item.quantity,
        unitPrice: product.price,
        salePrice,
      }
    })

    const reference = `STO-${randomUUID().slice(0, 16).toUpperCase()}`
    const orderId = `ORD-${randomUUID().slice(0, 12)}`

    const init = await paystackInitialize({
      email,
      amount: total,
      reference,
      callbackUrl: getCallbackUrl(req),
      metadata: { orderId, type: 'store' },
    })

    if (!init.status || !init.data) {
      res.status(502).json({ error: init.message || 'Paystack could not initialize the transaction.' })
      return
    }

    await OrderModel.create({
      orderId,
      items: orderItems,
      total,
      customerEmail: email.toLowerCase(),
      customerName: name,
      customerPhone: phone ?? '',
      customerAddress: address.trim(),
      paymentReference: reference,
      status: 'pending',
      expiresAt: new Date(Date.now() + 12 * 3600 * 1000),
    })

    res.json({
      authorization_url: init.data.authorization_url,
      reference,
      orderId,
    })
  } catch (err) {
    next(err)
  }
})

// Public: verify order payment
storeRouter.post('/orders/verify', async (req, res, next) => {
  try {
    if (!hasMongo || !hasPaystack) {
      res.status(503).json({
        error: 'Payments are not configured on the server (MONGODB_URI / PAYSTACK_SECRET).',
      })
      return
    }
    const parsed = verifyOrderSchema.safeParse(req.body)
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

    const status = data.status === 'success' ? 'paid' : 'failed'
    const order = await OrderModel.findOne({ paymentReference: reference })

    if (!order) {
      res.status(404).json({ error: 'Order not found for this reference.' })
      return
    }
    const wasPending = order.status === 'pending'

    // Paystack reports amounts in kobo — the paid amount must match the order total.
    if (status === 'paid' && data.amount !== Math.round(order.total * 100)) {
      order.status = 'failed'
      await order.save()
      res.status(409).json({ error: 'Paid amount does not match order total.' })
      return
    }

    order.status = status
    if (data.channel) order.channel = data.channel
    await order.save()

    if (status === 'paid') {
      // Guarded: re-verifying (e.g. page refresh) must not duplicate the transaction.
      const existingTx = await TransactionModel.findOne({ reference })
      if (!existingTx) {
        await TransactionModel.create({
          transactionId: `txn-${randomUUID().slice(0, 12)}`,
          reference,
          clientId: order.orderId,
          planTier: 'store',
          amount: order.total,
          currency: 'NGN',
          status: 'success',
          channel: data.channel ?? undefined,
        })
      }
      // Notify once — only on the pending → paid transition.
      if (wasPending) {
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

    res.json({
      reference,
      status,
      orderId: order.orderId,
      total: order.total,
      items: order.items,
      customerName: order.customerName,
      customerAddress: order.customerAddress,
    })
  } catch (err) {
    next(err)
  }
})
