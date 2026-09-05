import type { Request } from 'express'
import { env } from '../config/env.js'

function firstHeader(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? ''
  return value ?? ''
}

function isLocal(urlOrHost: string): boolean {
  return urlOrHost.includes('localhost') || urlOrHost.includes('127.0.0.1')
}

// An explicitly configured production callback URL wins. Otherwise the URL is
// derived from the incoming request, so preview deployments and redeploys
// never redirect to a stale or dead address. Local dev keeps working because
// a localhost API host falls through to the configured localhost frontend URL.
export function getCallbackUrl(req: Request): string {
  const configured = env.paystackCallbackUrl
  if (configured && !isLocal(configured)) return configured
  const host = firstHeader(req.headers['x-forwarded-host'] ?? req.headers.host)
  const proto = firstHeader(req.headers['x-forwarded-proto'] ?? req.protocol ?? 'https').split(',')[0] || 'https'
  if (host && !isLocal(host)) {
    return `${proto}://${host}/payment/callback`
  }
  return configured
}
