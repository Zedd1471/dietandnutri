import type { NextFunction, Request, Response } from 'express'

export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const start = Date.now()
  const method = req.method
  const path = req.originalUrl

  res.on('finish', () => {
    const ms = Date.now() - start
    const status = res.statusCode
    const level = status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info'
    const msg = `[http] ${status} ${method} ${path} ${ms}ms`
    if (level === 'error') console.error(msg)
    else if (level === 'warn') console.warn(msg)
    else console.log(msg)
  })
  next()
}

function sanitizeString(val: string): string {
  return val.replace(/[<>]/g, '')
}

function sanitizeValue(val: unknown): unknown {
  if (typeof val === 'string') return sanitizeString(val)
  if (Array.isArray(val)) return val.map(sanitizeValue)
  if (val && typeof val === 'object' && !(val instanceof Date)) {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(val)) {
      out[k] = sanitizeValue(v)
    }
    return out
  }
  return val
}

export function sanitizeBody(req: Request, _res: Response, next: NextFunction) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body)
  }
  next()
}
