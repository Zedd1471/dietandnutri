import type { ComponentType, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type {
  ActivityClient,
  ActivityOrder,
  ActivityPayment,
  BmiBand,
  DashboardKpi,
  OrderStatusSlice,
  TierSlice,
  WeekPoint,
} from '../lib/dashboardStats'
import type { ClientRecord } from '../lib/store'
import {
  followUpDaysLabel,
  formatFollowUpDate,
  type FollowUpClient,
} from '../lib/followUps'
import type { IconProps } from './icons'
import {
  CalendarIcon,
  ClipboardIcon,
  ClientsIcon,
  LayersIcon,
  OrdersIcon,
  StoreIcon,
  SuccessIcon,
  TrendDownIcon,
  TrendUpIcon,
  WalletIcon,
} from './icons'

/* ---------- KPI plate ---------- */

const KPI_ICON: Record<string, ComponentType<IconProps>> = {
  clients: ClientsIcon,
  revenue: WalletIcon,
  assessments: ClipboardIcon,
  success: SuccessIcon,
  followups: CalendarIcon,
  plans: LayersIcon,
  'store-revenue': StoreIcon,
  'store-orders': OrdersIcon,
}

export function KpiPlate({ kpi }: { kpi: DashboardKpi }) {
  const KpiIcon = KPI_ICON[kpi.id]
  const trend = kpi.trend
  return (
    <article
      className="kpi-plate"
      data-tone={kpi.tone}
      aria-label={`${kpi.label}: ${kpi.value}`}
    >
      <div className="kpi-top">
        <span className="kpi-icon" aria-hidden="true">
          {KpiIcon ? <KpiIcon size={15} /> : null}
        </span>
        <span className="kpi-label">{kpi.label}</span>
        {trend && (
          <span
            className="kpi-trend"
            data-dir={trend.dir}
            title={
              trend.dir === 'flat'
                ? 'No change vs previous week'
                : `${trend.dir === 'up' ? 'Up' : 'Down'} ${trend.pct}% vs previous week`
            }
          >
            {trend.dir === 'up' && <TrendUpIcon size={12} />}
            {trend.dir === 'down' && <TrendDownIcon size={12} />}
            {trend.pct}%
          </span>
        )}
      </div>
      <div className="kpi-value">{kpi.value}</div>
      <div className="kpi-context">{kpi.context}</div>
    </article>
  )
}

/* ---------- Chart plate shell ---------- */

interface ChartPlateProps {
  title: string
  desc?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}

export function ChartPlate({ title, desc, action, children, className = '' }: ChartPlateProps) {
  return (
    <section className={`chart-plate ${className}`.trim()}>
      <div className="chart-head">
        <div>
          <h3 className="chart-title">{title}</h3>
          {desc && <p className="chart-desc">{desc}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

/* ---------- Weekly trend: revenue area + signup bars ---------- */

const TREND_W = 640
const TREND_H = 230
const PAD = { t: 14, r: 10, b: 28, l: 46 }

const TREND_INTERVALS = 5

function niceRevenueMax(raw: number): number {
  if (raw <= 0) return 100_000
  const target = raw / TREND_INTERVALS
  const magnitude = 10 ** Math.floor(Math.log10(target))
  const normalized = target / magnitude
  const step =
    normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10
  return step * magnitude * TREND_INTERVALS
}

export function TrendChart({ weeks }: { weeks: WeekPoint[] }) {
  const innerW = TREND_W - PAD.l - PAD.r
  const innerH = TREND_H - PAD.t - PAD.b
  const maxRevenue = niceRevenueMax(Math.max(...weeks.map((w) => w.revenue), 1))
  const maxSignups = Math.max(...weeks.map((w) => w.signups), 1)
  const step = weeks.length > 1 ? innerW / (weeks.length - 1) : innerW
  const barW = Math.min(22, step * 0.42)
  const lastIndex = weeks.length - 1
  const totalSignups = weeks.reduce((s, w) => s + w.signups, 0)
  const totalRevenue = weeks.reduce((s, w) => s + w.revenue, 0)

  const x = (i: number) => PAD.l + i * step
  const yRev = (v: number) => PAD.t + innerH - (v / maxRevenue) * innerH
  const barH = (v: number) => (v / maxSignups) * innerH * 0.55

  const linePts = weeks.map((w, i) => `${x(i)},${yRev(w.revenue)}`).join(' ')
  const areaPts = `${PAD.l},${PAD.t + innerH} ${linePts} ${x(weeks.length - 1)},${PAD.t + innerH}`

  const gridVals = Array.from({ length: TREND_INTERVALS + 1 }, (_, i) => i / TREND_INTERVALS)
  const fmtNairaTick = (v: number) => {
    if (v === 0) return '0'
    if (v >= 1_000_000) return `₦${(v / 1_000_000).toFixed(v % 1_000_000 === 0 ? 0 : 1)}M`
    if (v >= 10_000) return `₦${Math.round(v / 1000)}k`
    return `₦${Math.round(v).toLocaleString('en-NG')}`
  }

  return (
    <div className="chart-well">
      <div className="chart-note">
        <span>
          <b>{totalSignups}</b> signup{totalSignups === 1 ? '' : 's'}
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <b>₦{totalRevenue.toLocaleString()}</b> confirmed
        </span>
        <span className="chart-note-now">current week highlighted</span>
      </div>
      <svg
        viewBox={`0 0 ${TREND_W} ${TREND_H}`}
        role="img"
        aria-label={`Weekly client signups and confirmed revenue over the last ${weeks.length} weeks`}
      >
        <defs>
          <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--dash-seg-2)" stopOpacity="0.34" />
            <stop offset="100%" stopColor="var(--dash-seg-2)" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {gridVals.map((g) => {
          const y = PAD.t + innerH - g * innerH
          return (
            <g key={g}>
              <line className="trend-grid-line" x1={PAD.l} y1={y} x2={TREND_W - PAD.r} y2={y} />
              <text className="trend-axis-label" x={PAD.l - 8} y={y + 3.5} textAnchor="end">
                {fmtNairaTick(maxRevenue * g)}
              </text>
            </g>
          )
        })}

        {weeks.map((w, i) => {
          const h = barH(w.signups)
          return (
            <rect
              key={`bar-${w.label}`}
              className={i === lastIndex ? 'trend-bar trend-bar-now' : 'trend-bar'}
              x={x(i) - barW / 2}
              y={PAD.t + innerH - h}
              width={barW}
              height={Math.max(h, 2)}
              rx={4}
              opacity={i === lastIndex ? 1 : 0.55}
            >
              <title>{`${w.label}: ${w.signups} signups`}</title>
            </rect>
          )
        })}

        <polygon className="trend-area" points={areaPts} />
        <polyline className="trend-line" points={linePts} />

        {weeks.map((w, i) => (
          <g key={`dot-${w.label}`} className={i === lastIndex ? 'trend-dot-g trend-dot-now' : 'trend-dot-g'}>
            <circle className="trend-dot-halo" cx={x(i)} cy={yRev(w.revenue)} r={7} />
            <circle className="trend-dot" cx={x(i)} cy={yRev(w.revenue)} r={3.5}>
              <title>{`${w.label}: ₦${w.revenue.toLocaleString()} confirmed`}</title>
            </circle>
          </g>
        ))}

        {weeks.map((w, i) => {
          const anchor = i === 0 ? 'start' : i === weeks.length - 1 ? 'end' : 'middle'
          const minor = i % 2 === 1 && i !== weeks.length - 1
          return (
            <text
              key={`x-${w.label}`}
              className={`trend-axis-label${minor ? ' trend-x-minor' : ''}`}
              x={x(i)}
              y={TREND_H - 8}
              textAnchor={anchor}
            >
              {w.label}
            </text>
          )
        })}
      </svg>
      <div className="trend-legend" style={{ marginTop: 8 }}>
        <span>
          <i className="sw-signups" aria-hidden="true" /> Signups (bars)
        </span>
        <span>
          <i className="sw-revenue" aria-hidden="true" /> Confirmed revenue (line)
        </span>
      </div>
    </div>
  )
}

/* ---------- Plan tier split ---------- */

export function TierSplit({ tiers }: { tiers: TierSlice[] }) {
  const total = tiers.reduce((s, t) => s + t.count, 0)
  if (total === 0) {
    return (
      <>
        <div className="tier-bar tier-bar-empty" role="img" aria-label="No clients assigned to tiers yet" />
        <p className="chart-desc" style={{ marginTop: 10, marginBottom: 0 }}>
          No clients assigned to tiers yet.
        </p>
      </>
    )
  }
  return (
    <>
      <div className="tier-bar" role="img" aria-label={tiers.map((t) => `${t.label}: ${t.count}`).join(', ')}>
        {tiers.map((t) =>
          t.count === 0 ? null : (
            <div
              key={t.id}
              className="tier-seg"
              data-tier={t.id}
              style={{ flex: `${t.count} 1 0%` }}
              title={`${t.label}: ${t.count}`}
            >
              {t.count / total >= 0.12 ? t.count : ''}
            </div>
          ),
        )}
      </div>
      <ul className="tier-tiles">
        {tiers.map((t) => (
          <li key={t.id} data-tier={t.id}>
            <span className="tier-tile-label">
              <i className="sw" aria-hidden="true" />
              {t.label}
            </span>
            <strong>{t.count}</strong>
            <span className="tier-tile-share">{Math.round((t.count / total) * 100)}%</span>
          </li>
        ))}
      </ul>
      <p className="chart-desc">
        {total} active client{total === 1 ? '' : 's'} by assigned plan tier.
      </p>
    </>
  )
}

/* ---------- BMI bands ---------- */

export function BmiBars({ bands }: { bands: BmiBand[] }) {
  const max = Math.max(...bands.map((b) => b.count), 1)
  return (
    <div className="bmi-rows">
      {bands.map((b) => (
        <div className="bmi-row" data-band={b.id} key={b.id}>
          <span className="bmi-label">{b.label}</span>
          <div
            className="bmi-track"
            role="img"
            aria-label={`${b.label}: ${b.count} client${b.count === 1 ? '' : 's'}`}
          >
            <div
              className="bmi-fill"
              style={{ width: b.count === 0 ? '0%' : `${(b.count / max) * 100}%` }}
            />
          </div>
          <span className="bmi-count">{b.count}</span>
        </div>
      ))}
    </div>
  )
}

/* ---------- Order status breakdown ---------- */

export function OrderStatusBars({ statuses }: { statuses: OrderStatusSlice[] }) {
  const max = Math.max(...statuses.map((s) => s.count), 1)
  return (
    <div className="bmi-rows">
      {statuses.map((s) => (
        <div className="bmi-row" data-band={s.id} key={s.id}>
          <span className="bmi-label">{s.label}</span>
          <div
            className="bmi-track"
            role="img"
            aria-label={`${s.label}: ${s.count} order${s.count === 1 ? '' : 's'}`}
          >
            <div
              className="bmi-fill"
              style={{ width: s.count === 0 ? '0%' : `${(s.count / max) * 100}%` }}
            />
          </div>
          <span className="bmi-count">{s.count}</span>
        </div>
      ))}
    </div>
  )
}

/* ---------- Intake queue: clients still missing a plan ---------- */

export function IntakeQueue({ clients }: { clients: ClientRecord[] }) {
  if (clients.length === 0) {
    return <p className="dash-empty">Every active client has a plan built.</p>
  }
  return (
    <ul className="activity-list intake-list">
      {clients.map((r) => (
        <li className="activity-row" key={r.client.clientId}>
          <span className="activity-avatar" aria-hidden="true">
            {r.client.fullName.charAt(0)}
          </span>
          <div className="activity-body">
            <span className="activity-name">{r.client.fullName}</span>
            <span className="activity-meta">
              {r.assessment?.completed ? 'Assessment done' : 'Awaiting assessment'} ·{' '}
              {r.transaction?.status === 'success' ? 'Paid' : 'Unpaid'}
            </span>
          </div>
          <span className="intake-actions">
            <Link to={`/admin/build/${r.client.clientId}`} className="dash-link">
              Build plan
            </Link>
            <Link
              to={`/admin/clients?q=${encodeURIComponent(r.client.fullName)}`}
              className="dash-link dash-link-quiet"
            >
              Open
            </Link>
          </span>
        </li>
      ))}
    </ul>
  )
}

/* ---------- Follow-up agenda: real list, urgency first ---------- */

const FOLLOW_STATUS_ORDER: Record<FollowUpClient['status'], number> = {
  overdue: 0,
  due: 1,
  upcoming: 2,
}

export function FollowAgenda({ items, max = 5 }: { items: FollowUpClient[]; max?: number }) {
  const sorted = [...items]
    .sort(
      (a, b) =>
        FOLLOW_STATUS_ORDER[a.status] - FOLLOW_STATUS_ORDER[b.status] ||
        a.daysUntilFollowUp - b.daysUntilFollowUp,
    )
    .slice(0, max)
  if (sorted.length === 0) {
    return <p className="dash-empty">No open follow-ups — everyone is on schedule.</p>
  }
  return (
    <ul className="activity-list agenda-list">
      {sorted.map((f) => (
        <li className="activity-row" key={f.clientId}>
          <span className="activity-avatar" aria-hidden="true">
            {f.fullName.charAt(0)}
          </span>
          <div className="activity-body">
            <span className="activity-name">{f.fullName}</span>
            <span className="activity-meta">
              <span className="agenda-dot" data-status={f.status} aria-hidden="true" />
              {followUpDaysLabel(f.daysUntilFollowUp)} · {formatFollowUpDate(f.nextFollowUp)}
            </span>
          </div>
          <Link
            to={`/admin/clients?q=${encodeURIComponent(f.fullName)}`}
            className="dash-link"
          >
            Open
          </Link>
        </li>
      ))}
    </ul>
  )
}

/* ---------- Activity lists ---------- */

const STAGE_LABEL: Record<ActivityClient['stage'], string> = {
  plan: 'Plan built',
  assessment: 'Assessment done',
  payment: 'Payment confirmed',
  new: 'Awaiting payment',
}

export function ClientActivity({ items }: { items: ActivityClient[] }) {
  if (items.length === 0) {
    return <p className="dash-empty">No client activity in this window.</p>
  }
  return (
    <ul className="activity-list">
      {items.map((c) => (
        <li className="activity-row" key={c.clientId}>
          <span className="activity-avatar" aria-hidden="true">
            {c.name.charAt(0)}
          </span>
          <div className="activity-body">
            <span className="activity-name">{c.name}</span>
            <span className="activity-meta">
              {STAGE_LABEL[c.stage]} · {c.tier}
            </span>
          </div>
          <span className="activity-aside">{c.when}</span>
        </li>
      ))}
    </ul>
  )
}

export function PaymentActivity({ items }: { items: ActivityPayment[] }) {
  if (items.length === 0) {
    return <p className="dash-empty">No payments recorded yet.</p>
  }
  return (
    <ul className="activity-list">
      {items.map((p) => (
        <li className="activity-row" key={p.transactionId}>
          <span className="activity-avatar" aria-hidden="true">
            {p.name.charAt(0)}
          </span>
          <div className="activity-body">
            <span className="activity-name">{p.name}</span>
            <span className="activity-meta">
              {p.transactionId} ·{' '}
              <strong
                style={{
                  color:
                    p.status === 'success'
                      ? 'var(--dash-good)'
                      : p.status === 'pending'
                        ? 'var(--dash-warn)'
                        : 'var(--dash-bad)',
                }}
              >
                {p.status}
              </strong>
            </span>
          </div>
          <span className="activity-aside">
            <span className="activity-amount">₦{p.amount.toLocaleString()}</span>
            {p.when}
          </span>
        </li>
      ))}
    </ul>
  )
}

const ORDER_STATUS_COLOR: Record<ActivityOrder['status'], string> = {
  fulfilled: 'var(--dash-good)',
  paid: 'var(--dash-seg-2)',
  pending: 'var(--dash-warn)',
  failed: 'var(--dash-bad)',
}

export function OrderActivity({ items }: { items: ActivityOrder[] }) {
  if (items.length === 0) {
    return <p className="dash-empty">No store orders yet.</p>
  }
  return (
    <ul className="activity-list">
      {items.map((o) => (
        <li className="activity-row" key={o.orderId}>
          <span className="activity-avatar" aria-hidden="true">
            {o.customer.charAt(0)}
          </span>
          <div className="activity-body">
            <span className="activity-name">{o.customer}</span>
            <span className="activity-meta">
              {o.orderId} ·{' '}
              <strong style={{ color: ORDER_STATUS_COLOR[o.status] }}>{o.status}</strong>
            </span>
          </div>
          <span className="activity-aside">
            <span className="activity-amount">₦{o.total.toLocaleString()}</span>
            {o.when}
          </span>
        </li>
      ))}
    </ul>
  )
}
