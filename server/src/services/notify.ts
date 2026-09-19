import nodemailer from 'nodemailer'
import { env } from '../config/env.js'

type Transporter = ReturnType<typeof nodemailer.createTransport>

let transporter: Transporter | null = null

export function notificationsConfigured(): boolean {
  return Boolean(env.smtpUser && env.smtpAppPassword)
}

export function notifyRecipient(): string {
  return env.notifyTo || env.smtpUser
}

function getTransporter(): Transporter | null {
  if (!notificationsConfigured()) return null
  transporter ??= nodemailer.createTransport({
    service: 'gmail',
    auth: { user: env.smtpUser, pass: env.smtpAppPassword },
  })
  return transporter
}

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function adminOrigin(): string {
  try {
    return new URL(env.paystackCallbackUrl).origin
  } catch {
    return ''
  }
}

function shell(title: string, rows: string, cta?: { href: string; label: string }): string {
  const origin = adminOrigin()
  const button = cta && origin
    ? `<p style="margin:20px 0 0"><a href="${origin}${cta.href}" style="display:inline-block;background:#1a4d2e;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:700">${esc(cta.label)}</a></p>`
    : ''
  return `<div style="font-family:Arial,sans-serif;max-width:560px;color:#1a2a1e">
<h2 style="margin:0 0 4px">${esc(title)}</h2>
<p style="color:#5c6b5e;font-size:14px;margin:0 0 16px">Diet &amp; NutriPlus — automated notification</p>
<table style="width:100%;border-collapse:collapse;font-size:14px">
${rows}
</table>${button}</div>`
}

function row(label: string, value: unknown): string {
  return `<tr><td style="padding:8px 12px 8px 0;color:#5c6b5e;vertical-align:top;white-space:nowrap">${esc(label)}</td><td style="padding:8px 0;font-weight:600">${esc(value)}</td></tr>`
}

export interface PlanPurchaseDetails {
  customerName: string
  customerEmail: string
  customerPhone?: string
  plan: string
  amount: number
  reference: string
}

export function planPurchaseEmail(d: PlanPurchaseDetails): { subject: string; html: string } {
  const subject = `New plan purchase — ${d.plan} (₦${d.amount.toLocaleString()})`
  const html = shell(
    'New plan purchase',
    row('Customer', d.customerName) +
      row('Email', d.customerEmail) +
      row('Phone', d.customerPhone || '—') +
      row('Plan', d.plan) +
      row('Amount', `₦${d.amount.toLocaleString()}`) +
      row('Reference', d.reference),
    { href: '/admin/clients', label: 'Open Client Registry' },
  )
  return { subject, html }
}

export interface StoreOrderItem {
  name: string
  quantity: number
  salePrice: number
}

export interface StoreOrderDetails {
  orderId: string
  items: StoreOrderItem[]
  total: number
  customerName: string
  customerEmail: string
  customerPhone?: string
  customerAddress?: string
  reference: string
}

export function storeOrderEmail(d: StoreOrderDetails): { subject: string; html: string } {
  const subject = `New NutriStore order ${d.orderId} (₦${d.total.toLocaleString()})`
  const itemRows = d.items
    .map(
      (i) =>
        `<tr><td style="padding:8px 12px 8px 0">${esc(i.name)} × ${i.quantity}</td><td style="padding:8px 0;font-weight:600;text-align:right">₦${(i.salePrice * i.quantity).toLocaleString()}</td></tr>`,
    )
    .join('')
  const html = shell(
    `New NutriStore order — ${d.orderId}`,
    row('Customer', d.customerName) +
      row('Email', d.customerEmail) +
      row('Phone', d.customerPhone || '—') +
      row('Delivery address', d.customerAddress || '—') +
      row('Reference', d.reference) +
      `<tr><td colspan="2" style="padding:12px 0 4px;font-weight:700">Items</td></tr>` +
      itemRows +
      `<tr><td style="padding:12px 12px 0 0;font-weight:700">Total</td><td style="padding:12px 0 0;font-weight:700;text-align:right">₦${d.total.toLocaleString()}</td></tr>`,
    { href: '/admin/orders', label: 'Open Orders' },
  )
  return { subject, html }
}

// Notifications must never break payments — all failures are logged, never thrown.
export async function notifyClinician(subject: string, html: string): Promise<void> {
  const t = getTransporter()
  if (!t) {
    console.warn('[notify] SMTP not configured — skipping clinician email:', subject)
    return
  }
  try {
    await t.sendMail({ from: env.smtpUser, to: notifyRecipient(), subject, html })
    console.log('[notify] clinician email sent:', subject)
  } catch (err) {
    console.error('[notify] failed to send clinician email:', (err as Error).message)
  }
}

export interface ClientReminderDetails {
  clientName: string
  clientEmail: string
  tier: string
}

export function clientReminderEmail(d: ClientReminderDetails): { subject: string; html: string } {
  const firstName = d.clientName.split(' ')[0]
  const subject = `Your follow-up consultation — Diet & NutriPlus`
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;color:#1a2a1e">
<h2 style="margin:0 0 4px">Hi ${esc(firstName)},</h2>
<p style="color:#5c6b5e;font-size:14px;margin:0 0 16px">Diet &amp; NutriPlus — follow-up reminder</p>
<p style="font-size:15px;line-height:1.6;margin:0 0 16px">
This is a friendly reminder that your follow-up consultation is due.
We'd love to check in on your progress and make any adjustments to your nutrition plan.
</p>
<p style="font-size:15px;line-height:1.6;margin:0 0 16px">
Please reply to this email or reach out to us to schedule your follow-up session.
</p>
<p style="font-size:15px;line-height:1.6;margin:0 0 24px">
Best regards,<br/>
<strong>Diet &amp; NutriPlus Team</strong>
</p>
<p style="color:#5c6b5e;font-size:12px;margin:0">
This is an automated reminder for your ${esc(d.tier)} plan follow-up.
</p>
</div>`
  return { subject, html }
}

export async function sendToClient(email: string, subject: string, html: string): Promise<boolean> {
  const t = getTransporter()
  if (!t) {
    console.warn('[notify] SMTP not configured — cannot send to client:', email)
    return false
  }
  try {
    await t.sendMail({ from: env.smtpUser, to: email, subject, html })
    console.log('[notify] client email sent:', email, subject)
    return true
  } catch (err) {
    console.error('[notify] failed to send client email:', email, (err as Error).message)
    return false
  }
}
