import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMockClients, normalizeClientRecords, type ClientRecord } from '../../lib/store'
import type { StoreOrder } from '../../lib/types'
import { api } from '../../lib/api'
import {
  buildDashboardSnapshot,
} from '../../lib/dashboardStats'
import {
  BmiBars,
  ChartPlate,
  ClientActivity,
  FollowPulse,
  KpiPlate,
  OrderActivity,
  OrderStatusBars,
  PaymentActivity,
  TierSplit,
  TrendChart,
} from '../../components/dashboard'
import '../../dashboard.css'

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
  const [loading, setLoading] = useState(true)
  const [sandbox, setSandbox] = useState(false)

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
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const snapshot = useMemo(
    () => buildDashboardSnapshot(records, orders),
    [records, orders],
  )

  const period = useMemo(() => {
    const end = new Date()
    const start = new Date(Date.now() - 7 * 86_400_000)
    const fmt = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
    return `${fmt(start)} – ${fmt(end)}`
  }, [])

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
          <h2>Clinical overview</h2>
          <p className="dash-sub">
            Practice performance across intake, payments, assessments and meal-plan delivery.
          </p>
        </div>
        <div className="dash-head-meta">
          <span className="dash-pill">{period}</span>
          <span className="dash-pill">8-week window</span>
          <span className={`dash-pill${sandbox ? '' : ' dash-pill-live'}`}>
            {sandbox ? 'Sandbox data' : 'Live data'}
          </span>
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
        <ChartPlate
          title="Intake & revenue"
          desc="Weekly signups against confirmed payment value, last 8 weeks."
        >
          <TrendChart weeks={snapshot.weekly} />
        </ChartPlate>

        <div className="dash-col">
          <ChartPlate title="Plan tier mix" desc="How active clients are distributed across tiers.">
            <TierSplit tiers={snapshot.tiers} />
          </ChartPlate>

          <ChartPlate
            title="BMI at assessment"
            desc={`${snapshot.totals.assessments} completed intakes banded by measured BMI.`}
          >
            <BmiBars bands={snapshot.bmiBands} />
          </ChartPlate>
        </div>
      </div>

      <div className="dash-grid-bottom">
        <ChartPlate
          title="Follow-up pulse"
          desc="Open follow-ups by urgency."
          action={
            <Link to="/admin/follow-up" className="dash-link">
              Open list
            </Link>
          }
        >
          <FollowPulse pulse={snapshot.followUp} />
        </ChartPlate>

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
