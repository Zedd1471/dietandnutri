import type { NextFunction, Request, Response } from 'express'

type RateEntry = { count: number; resetAt: number }

const buckets = new Map<string, RateEntry>()

function getClientIp(req: Request): string {
  const raw = (req.ip ?? req.headers['x-forwarded-for'] ?? 'unknown') as string
  return raw.split(',')[0].trim()
}

export function rateLimit(opts: { windowMs: number; max: number; key?: string }) {
  const { windowMs, max, key } = opts
  return (req: Request, res: Response, next: NextFunction) => {
    const id = `${key ?? 'default'}:${getClientIp(req)}`
    const now = Date.now()
    const entry = buckets.get(id)
    if (entry && entry.resetAt > now) {
      if (entry.count >= max) {
        res.setHeader('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)))
        res.status(429).json({ error: 'Too many requests. Please try again later.' })
        return
      }
      entry.count++
    } else {
      buckets.set(id, { count: 1, resetAt: now + windowMs })
    }
    next()
  }
}

// Periodic cleanup of stale buckets (every 60s).
setInterval(() => {
  const now = Date.now()
  for (const [k, v] of buckets) {
    if (v.resetAt <= now) buckets.delete(k)
  }
}, 60_000).unref()
