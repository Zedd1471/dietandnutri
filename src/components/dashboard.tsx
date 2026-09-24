import type { ReactNode } from 'react'
import type {
  ActivityClient,
  ActivityOrder,
  ActivityPayment,
  BmiBand,
  DashboardKpi,
  FollowUpPulse,
  OrderStatusSlice,
  TierSlice,
  WeekPoint,
} from '../lib/dashboardStats'

/* ---------- KPI plate ---------- */

export function KpiPlate({ kpi }: { kpi: DashboardKpi }) {
  return (
    <article
      className={`kpi-plate${kpi.wide ? ' kpi-plate-wide' : ''}`}
      data-tone={kpi.tone}
      aria-label={`${kpi.label}: ${kpi.value}`}
    >
      <div className="kpi-value">{kpi.value}</div>
      <div className="kpi-label">{kpi.label}</div>
      <div className="kpi-context">{kpi.context}</div>
      <span className="kpi-rule" aria-hidden="true" />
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

  const x = (i: number) => PAD.l + i * step
  const yRev = (v: number) => PAD.t + innerH - (v / maxRevenue) * innerH
  const barH = (v: number) => (v / maxSignups) * innerH * 0.55

  const linePts = weeks.map((w, i) => `${x(i)},${yRev(w.revenue)}`).join(' ')
  const areaPts = `${PAD.l},${PAD.t + innerH} ${linePts} ${x(weeks.length - 1)},${PAD.t + innerH}`

  const gridVals = Array.from({ length: TREND_INTERVALS + 1 }, (_, i) => i / TREND_INTERVALS)
  const fmtNairaTick = (v: number) => {
    if (v === 0) return '0'
    if (v >= 1_000_000) return `₦${(v / 1_000_000).toFixed(v % 1_000_000 === 0 ? 0 : 1)}M`
    return `₦${Math.round(v / 1000)}k`
  }

  return (
    <div className="chart-well">
      <svg
        viewBox={`0 0 ${TREND_W} ${TREND_H}`}
        role="img"
        aria-label="Weekly client signups and confirmed revenue over the last 8 weeks"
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
              x={x(i) - barW / 2}
              y={PAD.t + innerH - h}
              width={barW}
              height={Math.max(h, 2)}
              rx={4}
              fill="var(--dash-seg-1)"
              opacity={0.55}
            >
              <title>{`${w.label}: ${w.signups} signups`}</title>
            </rect>
          )
        })}

        <polygon className="trend-area" points={areaPts} />
        <polyline className="trend-line" points={linePts} />

        {weeks.map((w, i) => (
          <g key={`dot-${w.label}`}>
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
      <ul className="tier-legend">
        {tiers.map((t) => (
          <li key={t.id}>
            <span className="sw" data-tier={t.id} aria-hidden="true" />
            {t.label}
            <strong>{t.count}</strong>
          </li>
        ))}
      </ul>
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

/* ---------- Follow-up pulse ---------- */

export function FollowPulse({ pulse }: { pulse: FollowUpPulse }) {
  const hasAny = pulse.overdue + pulse.due + pulse.upcoming > 0
  return (
    <>
      <div
        className="pulse-bar"
        role="img"
        aria-label={
          hasAny
            ? `${pulse.overdue} overdue, ${pulse.due} due soon, ${pulse.upcoming} upcoming`
            : 'No open follow-ups'
        }
      >
        {hasAny ? (
          <>
            <div className="pulse-seg" data-state="overdue" style={{ flex: `${Math.max(pulse.overdue, 0.001)} 1 0%` }} />
            <div className="pulse-seg" data-state="due" style={{ flex: `${Math.max(pulse.due, 0.001)} 1 0%` }} />
            <div className="pulse-seg" data-state="upcoming" style={{ flex: `${Math.max(pulse.upcoming, 0.001)} 1 0%` }} />
          </>
        ) : null}
      </div>
      <div className="pulse-counts">
        <div className="pulse-count" data-state="overdue">
          <b>{pulse.overdue}</b>
          <span>Overdue</span>
        </div>
        <div className="pulse-count" data-state="due">
          <b>{pulse.due}</b>
          <span>Due soon</span>
        </div>
        <div className="pulse-count" data-state="upcoming">
          <b>{pulse.upcoming}</b>
          <span>Upcoming</span>
        </div>
      </div>
      <p className="chart-desc" style={{ marginTop: 0 }}>
        {pulse.overdue > 0
          ? `${pulse.overdue} of ${pulse.total} open follow-ups are past their date.`
          : `No overdue follow-ups across ${pulse.total} open items.`}
      </p>
    </>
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
