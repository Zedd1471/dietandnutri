import { buildMockFollowUps } from './followUps'
import type { ClientRecord } from './store'
import type { OrderStatus, StoreOrder, TransactionStatus } from './types'

export type KpiTone = 'neutral' | 'good' | 'warn' | 'bad'

export interface KpiTrend {
  dir: 'up' | 'down' | 'flat'
  pct: number
}

export interface DashboardKpi {
  id: string
  label: string
  value: string
  context: string
  tone: KpiTone
  trend?: KpiTrend
  wide?: boolean
}

export interface WeekPoint {
  label: string
  signups: number
  revenue: number
}

export interface TierSlice {
  id: 'essential' | 'plus' | 'clinical' | 'none'
  label: string
  count: number
}

export interface BmiBand {
  id: 'under' | 'healthy' | 'over' | 'obese'
  label: string
  count: number
}

export interface ActivityClient {
  clientId: string
  name: string
  tier: string
  stage: 'plan' | 'assessment' | 'payment' | 'new'
  when: string
}

export interface ActivityPayment {
  transactionId: string
  name: string
  amount: number
  status: TransactionStatus
  when: string
}

export interface FollowUpPulse {
  overdue: number
  due: number
  upcoming: number
  total: number
}

export interface OrderStatusSlice {
  id: OrderStatus
  label: string
  count: number
}

export interface ActivityOrder {
  orderId: string
  customer: string
  total: number
  status: OrderStatus
  when: string
}

export interface OrderTotals {
  total: number
  revenue: number
  awaiting: number
  fulfilled: number
  pending: number
  failed: number
}

export interface DashboardSnapshot {
  kpis: DashboardKpi[]
  weekly: WeekPoint[]
  tiers: TierSlice[]
  bmiBands: BmiBand[]
  followUp: FollowUpPulse
  recentClients: ActivityClient[]
  recentPayments: ActivityPayment[]
  orderStatus: OrderStatusSlice[]
  recentOrders: ActivityOrder[]
  orderTotals: OrderTotals
  totals: {
    clients: number
    revenue: number
    assessments: number
    plans: number
    successRate: number
  }
}

const WEEK_MS = 7 * 86_400_000
const DEFAULT_WEEKS = 8

function formatNaira(n: number): string {
  if (n >= 1_000_000) return `₦${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `₦${Math.round(n / 1_000)}k`
  return `₦${n}`
}

function relativeDay(d: Date | string | number): string {
  const time = d instanceof Date ? d.getTime() : new Date(d).getTime()
  if (Number.isNaN(time)) return '—'
  const diff = Date.now() - time
  const day = 86_400_000
  if (diff < 3_600_000) return 'Just now'
  if (diff < day) {
    const h = Math.round(diff / 3_600_000)
    return `${h}h ago`
  }
  const days = Math.round(diff / day)
  if (days === 1) return 'Yesterday'
  if (days < 30) return `${days}d ago`
  return new Date(time).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

function timeOf(value: Date | string | number | null | undefined): number {
  if (value == null) return 0
  const time = value instanceof Date ? value.getTime() : new Date(value).getTime()
  return Number.isNaN(time) ? 0 : time
}

function tierOf(r: ClientRecord): 'essential' | 'plus' | 'clinical' | 'none' {
  const t = r.client.planTier
  if (t === 'essential' || t === 'plus' || t === 'clinical') return t
  return 'none'
}

function bmiBand(bmi: number): BmiBand['id'] {
  if (bmi < 18.5) return 'under'
  if (bmi < 25) return 'healthy'
  if (bmi < 30) return 'over'
  return 'obese'
}

function buildWeekly(records: ClientRecord[], weeks: number): WeekPoint[] {
  const span = Math.max(1, Math.min(24, Math.round(weeks)))
  const now = Date.now()
  const buckets: WeekPoint[] = []
  for (let i = span - 1; i >= 0; i--) {
    const start = now - (i + 1) * WEEK_MS
    const end = now - i * WEEK_MS
    let signups = 0
    let revenue = 0
    for (const r of records) {
      const ts = r.transaction ? timeOf(r.transaction.timestamp) : 0
      if (!ts || ts < start || ts >= end) continue
      signups += 1
      if (r.transaction?.status === 'success') revenue += r.transaction.amount
    }
    const label = new Date(end - 86_400_000).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
    })
    buckets.push({ label, signups, revenue })
  }
  return buckets
}

function stageOf(r: ClientRecord): ActivityClient['stage'] {
  if (r.plan) return 'plan'
  if (r.assessment?.completed) return 'assessment'
  if (r.transaction?.status === 'success') return 'payment'
  return 'new'
}

function trendOf(weekly: WeekPoint[], pick: (w: WeekPoint) => number): KpiTrend | undefined {
  if (weekly.length < 2) return undefined
  const last = pick(weekly[weekly.length - 1])
  const prev = pick(weekly[weekly.length - 2])
  if (prev === 0) {
    return last > 0 ? { dir: 'up', pct: 100 } : { dir: 'flat', pct: 0 }
  }
  const pct = Math.round(((last - prev) / prev) * 100)
  return { dir: pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat', pct: Math.abs(pct) }
}

export function buildDashboardSnapshot(
  input: ClientRecord[],
  ordersInput: StoreOrder[] = [],
  weeks: number = DEFAULT_WEEKS,
): DashboardSnapshot {
  const records = Array.isArray(input) ? input : []
  const orders = Array.isArray(ordersInput) ? ordersInput : []
  const paid = records.filter((r) => r.transaction?.status === 'success')
  const assessments = records.filter((r) => r.assessment?.completed)
  const plans = records.filter((r) => r.plan)
  const attempted = records.filter((r) => r.transaction !== null)
  const successRate = attempted.length
    ? Math.round((paid.length / attempted.length) * 100)
    : 0
  const revenue = paid.reduce((sum, r) => sum + (r.transaction?.amount ?? 0), 0)

  const followUps = buildMockFollowUps(records)
  const pulse: FollowUpPulse = {
    overdue: followUps.filter((f) => f.status === 'overdue').length,
    due: followUps.filter((f) => f.status === 'due').length,
    upcoming: followUps.filter((f) => f.status === 'upcoming').length,
    total: followUps.length,
  }

  const orderRevenue = orders
    .filter((o) => o.status === 'paid' || o.status === 'fulfilled')
    .reduce((sum, o) => sum + o.total, 0)
  const awaitingFulfillment = orders.filter((o) => o.status === 'paid').length
  const fulfilledOrders = orders.filter((o) => o.status === 'fulfilled').length
  const pendingOrders = orders.filter((o) => o.status === 'pending').length
  const failedOrders = orders.filter((o) => o.status === 'failed').length

  const orderTotals: OrderTotals = {
    total: orders.length,
    revenue: orderRevenue,
    awaiting: awaitingFulfillment,
    fulfilled: fulfilledOrders,
    pending: pendingOrders,
    failed: failedOrders,
  }

  const weekly = buildWeekly(records, weeks)

  const kpis: DashboardKpi[] = [
    {
      id: 'clients',
      label: 'Active clients',
      value: String(records.length),
      context: `${plans.length} with a plan`,
      tone: 'neutral',
      trend: trendOf(weekly, (w) => w.signups),
    },
    {
      id: 'revenue',
      label: 'Revenue',
      value: formatNaira(revenue),
      context: `${paid.length} payments`,
      tone: 'good',
      trend: trendOf(weekly, (w) => w.revenue),
    },
    {
      id: 'assessments',
      label: 'Assessments',
      value: `${Math.round((assessments.length / Math.max(records.length, 1)) * 100)}%`,
      context: `${assessments.length} of ${records.length}`,
      tone: 'neutral',
    },
    {
      id: 'success',
      label: 'Pay success',
      value: `${successRate}%`,
      context: `${attempted.length} attempts`,
      tone: successRate >= 70 ? 'good' : 'warn',
    },
    {
      id: 'followups',
      label: 'Follow-ups',
      value: String(pulse.overdue + pulse.due),
      context:
        pulse.overdue > 0
          ? `${pulse.overdue} late · ${pulse.due} due`
          : pulse.due > 0
            ? `${pulse.due} due · none late`
            : 'None open',
      tone: pulse.overdue > 0 ? 'bad' : pulse.due > 0 ? 'warn' : 'good',
    },
    {
      id: 'plans',
      label: 'Plans built',
      value: String(plans.length),
      context: `${records.length - plans.length} pending`,
      tone: 'neutral',
    },
    {
      id: 'store-revenue',
      label: 'Store rev.',
      value: formatNaira(orderRevenue),
      context: `${fulfilledOrders} fulf. · ${awaitingFulfillment} wait`,
      tone: orderRevenue > 0 ? 'good' : 'neutral',
    },
    {
      id: 'store-orders',
      label: 'Store orders',
      value: String(orders.length),
      context:
        awaitingFulfillment > 0
          ? `${awaitingFulfillment} awaiting`
          : fulfilledOrders > 0
            ? `${fulfilledOrders} fulfilled`
            : 'None yet',
      tone: awaitingFulfillment > 0 ? 'warn' : orders.length > 0 ? 'good' : 'neutral',
    },
  ]

  const tierCounts: Record<TierSlice['id'], number> = {
    essential: 0,
    plus: 0,
    clinical: 0,
    none: 0,
  }
  for (const r of records) tierCounts[tierOf(r)] += 1

  const tiers: TierSlice[] = [
    { id: 'essential', label: 'Essential', count: tierCounts.essential },
    { id: 'plus', label: 'NutriPlus', count: tierCounts.plus },
    { id: 'clinical', label: 'Premium', count: tierCounts.clinical },
    { id: 'none', label: 'No tier yet', count: tierCounts.none },
  ]

  const bmiCounts: Record<BmiBand['id'], number> = { under: 0, healthy: 0, over: 0, obese: 0 }
  for (const r of assessments) {
    const bmi = Number(r.assessment?.calculated_bmi)
    if (Number.isFinite(bmi)) bmiCounts[bmiBand(bmi)] += 1
  }

  const bmiBands: BmiBand[] = [
    { id: 'under', label: 'Underweight', count: bmiCounts.under },
    { id: 'healthy', label: 'Healthy', count: bmiCounts.healthy },
    { id: 'over', label: 'Overweight', count: bmiCounts.over },
    { id: 'obese', label: 'Obesity', count: bmiCounts.obese },
  ]

  const recentClients: ActivityClient[] = [...records]
    .sort((a, b) => timeOf(b.transaction?.timestamp) - timeOf(a.transaction?.timestamp))
    .slice(0, 6)
    .map((r) => ({
      clientId: r.client.clientId,
      name: r.client.fullName,
      tier: r.client.planTier ?? 'unassigned',
      stage: stageOf(r),
      when: r.transaction ? relativeDay(r.transaction.timestamp) : '—',
    }))

  const recentPayments: ActivityPayment[] = records
    .filter((r) => r.transaction)
    .sort((a, b) => timeOf(b.transaction?.timestamp) - timeOf(a.transaction?.timestamp))
    .slice(0, 5)
    .map((r) => ({
      transactionId: r.transaction!.transactionId,
      name: r.client.fullName,
      amount: r.transaction!.amount,
      status: r.transaction!.status,
      when: relativeDay(r.transaction!.timestamp),
    }))

  const orderStatusCounts: Record<OrderStatus, number> = {
    pending: 0,
    paid: 0,
    fulfilled: 0,
    failed: 0,
  }
  for (const o of orders) orderStatusCounts[o.status] += 1

  const orderStatus: OrderStatusSlice[] = [
    { id: 'pending', label: 'Pending', count: orderStatusCounts.pending },
    { id: 'paid', label: 'Paid', count: orderStatusCounts.paid },
    { id: 'fulfilled', label: 'Fulfilled', count: orderStatusCounts.fulfilled },
    { id: 'failed', label: 'Failed', count: orderStatusCounts.failed },
  ]

  const recentOrders: ActivityOrder[] = [...orders]
    .sort((a, b) => timeOf(b.createdAt) - timeOf(a.createdAt))
    .slice(0, 5)
    .map((o) => ({
      orderId: o.orderId,
      customer: o.customerName,
      total: o.total,
      status: o.status,
      when: o.createdAt ? relativeDay(o.createdAt) : '—',
    }))

  return {
    kpis,
    weekly,
    tiers,
    bmiBands,
    followUp: pulse,
    recentClients,
    recentPayments,
    orderStatus,
    recentOrders,
    orderTotals,
    totals: {
      clients: records.length,
      revenue,
      assessments: assessments.length,
      plans: plans.length,
      successRate,
    },
  }
}
