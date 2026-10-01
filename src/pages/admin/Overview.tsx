import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMockClients, normalizeClientRecords, type ClientRecord } from '../../lib/store'
import type { StoreOrder } from '../../lib/types'
import { api } from '../../lib/api'
import { buildDashboardSnapshot } from '../../lib/dashboardStats'
import { buildMockFollowUps, type FollowUpClient } from '../../lib/followUps'
import { downloadCsv } from '../../lib/exportCsv'
import {
  BmiBars,
  ChartPlate,
  ClientActivity,
  FollowAgenda,
  IntakeQueue,
  KpiPlate,
  OrderActivity,
  OrderStatusBars,
  PaymentActivity,
  TierSplit,
  TrendChart,
} from '../../components/dashboard'
import { DownloadIcon } from '../../components/icons'
import '../../dashboard.css'

const RANGES = [4, 8, 12] as const
type Range = (typeof RANGES)[number]

function DashboardSkeleton() {
  return (
    <div className="dash-skeleton" aria-busy="true" aria-label="Loading overview">
      <div className="dash-skeleton-row">
        {Array.from({ length: 8 }, (_, i) => (
          <div className="dash-skeleton-plate" key={i} />
        ))}
      </div>
      <div className="dash-skeleton-row" style={{ gridTemplateColumns: '1.55fr 1fr' }}>
        <div className="dash-skeleton-wide" />
        <div className="dash-skeleton-wide" />
      </div>
    </div>
  )
}

export function Overview() {
  const [records, setRecords] = useState<ClientRecord[]>([])
  const [orders, setOrders] = useState<StoreOrder[]>([])
  const [serverFollowUps, setServerFollowUps] = useState<FollowUpClient[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [sandbox, setSandbox] = useState(false)
  const [range, setRange] = useState<Range>(8)

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const res = await api<{ records: ClientRecord[] }>('/admin/clients')
        if (!active) return
        setRecords(normalizeClientRecords(res.records))
        setSandbox(false)
      } catch {
        if (!active) return
        setRecords(normalizeClientRecords(getMockClients()))
        setSandbox(true)
      }
      try {
        const orderRes = await api<{ orders: StoreOrder[] }>('/admin/orders')
        if (active) setOrders(orderRes.orders ?? [])
      } catch {
        if (active) setOrders([])
      }
      try {
        const followRes = await api<{ followUps: FollowUpClient[] }>('/admin/follow-ups')
        if (active) setServerFollowUps(followRes.followUps ?? [])
      } catch {
        if (active) setServerFollowUps(null)
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const snapshot = useMemo(
    () => buildDashboardSnapshot(records, orders, range),
    [records, orders, range],
  )

  const followUps = useMemo(
    () => (serverFollowUps ?? (sandbox ? buildMockFollowUps(records) : [])),
    [serverFollowUps, sandbox, records],
  )

  const intakeClients = useMemo(
    () => records.filter((r) => !r.plan).slice(0, 6),
    [records],
  )

  const rangeLabel = useMemo(() => {
    const fmt = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
    const end = new Date()
    const start = new Date(Date.now() - range * 7 * 86_400_000)
    return `${fmt(start)} – ${fmt(end)}`
  }, [range])

  function handleExport() {
    const rows: (string | number)[][] = [
      ['Diet & NutriPlus — clinical overview'],
      ['Generated', new Date().toLocaleString('en-GB')],
      ['Range', `${range} weeks (${rangeLabel})`],
      [],
      ['Metric', 'Value', 'Context'],
      ...snapshot.kpis.map((k) => [k.label, k.value, k.context]),
      [],
      ['Week', 'Signups', 'Revenue (NGN)'],
      ...snapshot.weekly.map((w) => [w.label, w.signups, w.revenue]),
      [],
      ['Plan tier', 'Clients'],
      ...snapshot.tiers.map((t) => [t.label, t.count]),
      [],
      ['BMI band', 'Clients'],
      ...snapshot.bmiBands.map((b) => [b.label, b.count]),
    ]
    downloadCsv(`nutriplus-overview-${new Date().toISOString().slice(0, 10)}.csv`, rows)
  }

  if (loading) {
    return (
      <div className="dash">
        <DashboardSkeleton />
      </div>
    )
  }

  return (
    <div className="dash">
      <header className="dash-head">
        <div>
          <span className="dash-eyebrow">Dashboard</span>
          <h2>Clinical overview</h2>
          <p className="dash-sub">
            Practice performance across intake, payments, assessments and meal-plan delivery.
          </p>
        </div>
        <div className="dash-head-meta">
          <div className="seg-control" role="group" aria-label="Chart date range">
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                className={range === r ? 'active' : ''}
                aria-pressed={range === r}
                onClick={() => setRange(r)}
              >
                {r}W
              </button>
            ))}
          </div>
          <span className="dash-pill">{rangeLabel}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleExport}>
            <DownloadIcon size={15} />
            Export CSV
          </button>
        </div>
      </header>

      {sandbox && (
        <div className="alert alert-info" style={{ marginBottom: 18 }}>
          <div>
            Live database not connected — figures come from the sample registry. Start the API
            server (<code>npm run dev:server</code>) with MONGODB_URI set to see real records.
          </div>
        </div>
      )}

      <div className="dash-kpis">
        {snapshot.kpis.map((kpi) => (
          <KpiPlate key={kpi.id} kpi={kpi} />
        ))}
      </div>

      <div className="dash-grid">
        <div className="dash-col">
          <ChartPlate
            title="Intake & revenue"
            desc={`Weekly signups against confirmed payment value, last ${range} weeks.`}
          >
            <TrendChart weeks={snapshot.weekly} />
          </ChartPlate>

          <ChartPlate
            title="Plan intake queue"
            desc="Clients without a built plan."
            action={
              <Link to="/admin/clients" className="dash-link">
                Registry
              </Link>
            }
          >
            <IntakeQueue clients={intakeClients} />
          </ChartPlate>
        </div>

        <div className="dash-col">
          <ChartPlate title="Plan tier mix" desc="How active clients are distributed across tiers.">
            <TierSplit tiers={snapshot.tiers} />
          </ChartPlate>

          <ChartPlate
            title="Follow-up agenda"
            desc="Next contacts, urgency first."
            action={
              <Link to="/admin/follow-up" className="dash-link">
                Open list
              </Link>
            }
          >
            <FollowAgenda items={followUps} />
          </ChartPlate>
        </div>
      </div>

      <div className="dash-grid-bottom">
        <ChartPlate
          title="Recent clients"
          desc="Latest movement in the registry."
          action={
            <Link to="/admin/clients" className="dash-link">
              Registry
            </Link>
          }
        >
          <ClientActivity items={snapshot.recentClients} />
        </ChartPlate>

        <ChartPlate
          title="Recent payments"
          desc="Newest Paystack transactions on file."
        >
          <PaymentActivity items={snapshot.recentPayments} />
        </ChartPlate>

        <ChartPlate
          title="BMI at assessment"
          desc={`${snapshot.totals.assessments} completed intakes banded by measured BMI.`}
        >
          <BmiBars bands={snapshot.bmiBands} />
        </ChartPlate>
      </div>

      <div className="dash-grid-bottom dash-grid-orders">
        <ChartPlate
          title="Store orders"
          desc={`${snapshot.orderTotals.total} total · ₦${snapshot.orderTotals.revenue.toLocaleString()} paid + fulfilled.`}
          action={
            <Link to="/admin/orders" className="dash-link">
              Open orders
            </Link>
          }
        >
          <OrderStatusBars statuses={snapshot.orderStatus} />
        </ChartPlate>

        <ChartPlate
          title="Recent store orders"
          desc="Newest NutriStore checkouts."
          action={
            <Link to="/admin/orders" className="dash-link">
              Manage
            </Link>
          }
        >
          <OrderActivity items={snapshot.recentOrders} />
        </ChartPlate>
      </div>
    </div>
  )
}
