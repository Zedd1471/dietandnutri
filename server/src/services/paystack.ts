import { createHmac, timingSafeEqual } from 'node:crypto'
import { env } from '../config/env.js'

const BASE = 'https://api.paystack.co'

interface InitializeInput {
  email: string
  amount: number
  reference: string
  callbackUrl: string
  metadata?: Record<string, unknown>
}

export interface PaystackInitializeResponse {
  status: boolean
  message: string
  data?: {
    authorization_url: string
    access_code: string
    reference: string
  }
}

export interface PaystackVerifyResponse {
  status: boolean
  message: string
  data?: {
    status: string
    reference: string
    amount: number
    currency: string
    paid_at: string | null
    channel: string | null
    customer?: { email?: string }
  }
}

export async function paystackInitialize(
  input: InitializeInput,
): Promise<PaystackInitializeResponse> {
  const response = await fetch(`${BASE}/transaction/initialize`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.paystackSecret}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: input.email,
      amount: Math.round(input.amount * 100),
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: input.metadata,
    }),
  })
  return (await response.json()) as PaystackInitializeResponse
}

export async function paystackVerify(reference: string): Promise<PaystackVerifyResponse> {
  const response = await fetch(`${BASE}/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${env.paystackSecret}` },
  })
  return (await response.json()) as PaystackVerifyResponse
}

export function verifyWebhookSignature(rawBody: string, signature: string): boolean {
  const expected = createHmac('sha512', env.paystackSecret).update(rawBody).digest('hex')
  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(signature))
  } catch {
    return false
  }
}
