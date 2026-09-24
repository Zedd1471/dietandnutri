import { useEffect, useState } from 'react'
import type { StoreOrder } from '../../lib/types'
import { api, ApiError } from '../../lib/api'
import { Reveal, Stagger, StaggerItem } from '../../components/motion'
import { Sparkles } from '../../components/Sparkles'

type Order = StoreOrder

const FILTERS = ['all', 'pending', 'paid', 'fulfilled', 'failed'] as const

function statusBadge(status: Order['status']) {
  const cls = status === 'paid' || status === 'fulfilled'
    ? 'badge-success'
    : status === 'pending'
      ? 'badge-pending'
      : 'badge-failed'
  return <span className={`badge ${cls}`}>{status}</span>
}

export function Orders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all')
  const [actioning, setActioning] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [clearing, setClearing] = useState(false)
  const [error, setError] = useState('')

  async function loadOrders() {
    setLoading(true)
    try {
      const data = await api<{ orders: Order[] }>('/admin/orders')
      setOrders(data.orders ?? [])
    } catch {
      setOrders([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadOrders()
  }, [])

  async function handleFulfill(orderId: string) {
    setActioning(orderId)
    try {
      await api(`/admin/orders/${orderId}/fulfill`, { method: 'PUT' })
      await loadOrders()
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Could not update the order.')
    } finally {
      setActioning(null)
    }
  }

  async function handleDelete(orderId: string) {
    if (!confirm(`Delete order ${orderId}? This cannot be undone.`)) return
    setError('')
    setDeletingId(orderId)
    try {
      await api(`/admin/orders/${orderId}`, { method: 'DELETE' })
      await loadOrders()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete this order.')
    } finally {
      setDeletingId(null)
    }
  }

  async function handleClearAll() {
    if (!confirm('Delete ALL orders? This cannot be undone.')) return
    if (!confirm('Second confirm: permanently clear the ENTIRE order history?')) return
    setError('')
    setClearing(true)
    try {
      await api('/admin/orders', {
        method: 'DELETE',
        body: JSON.stringify({ confirm: 'DELETE' }),
      })
      await loadOrders()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not clear orders.')
    } finally {
      setClearing(false)
    }
  }

  const filtered = filter === 'all' ? orders : orders.filter((o) => o.status === filter)
  const revenue = orders
    .filter((o) => o.status === 'paid' || o.status === 'fulfilled')
    .reduce((sum, o) => sum + o.total, 0)
  const awaiting = orders.filter((o) => o.status === 'paid').length

  return (
    <div className="admin-orders">
      <Reveal>
        <div className="admin-header">
          <h2>Orders</h2>
          {!loading && orders.length > 0 && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={clearing}
              onClick={() => void handleClearAll()}
            >
              {clearing ? 'Clearing…' : 'Clear all orders'}
            </button>
          )}
        </div>
      </Reveal>

      {error && (
        <div className="alert alert-danger" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}

      <Reveal>
        <div className="grid grid-3 admin-stats">
          <div className="card stat-card">
            <span className="stat">{orders.length}</span>
            <p className="muted small">Total orders</p>
          </div>
          <div className="card stat-card">
            <span className="stat">₦{revenue.toLocaleString()}</span>
            <p className="muted small">Revenue (paid + fulfilled)</p>
          </div>
          <div className="card stat-card">
            <span className="stat">{awaiting}</span>
            <p className="muted small">Awaiting fulfillment</p>
          </div>
        </div>
      </Reveal>

      <Reveal>
        <div className="category-chips admin-filters">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              className={`chip ${filter === f ? 'active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f[0].toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </Reveal>

      {loading ? (
        <div className="page-loader" role="status" aria-label="Loading orders">
          <span className="page-loader-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <Reveal>
          <div className="empty-state">
            <p className="muted">No {filter === 'all' ? '' : `${filter} `}orders yet.</p>
          </div>
        </Reveal>
      ) : (
        <Stagger className="order-list">
          {filtered.map((order) => (
            <StaggerItem key={order.orderId}>
              <div className="card order-card">
                <div className="order-card-head">
                  <div>
                    <strong>{order.orderId}</strong>
                    <p className="small muted">
                      {order.createdAt ? new Date(order.createdAt).toLocaleString() : ''}
                      {order.paymentReference ? ` · ${order.paymentReference}` : ''}
                    </p>
                  </div>
                  {statusBadge(order.status)}
                </div>
                <div className="order-card-body">
                  <p><strong>{order.customerName}</strong></p>
                  <p className="small muted">{order.customerEmail}{order.customerPhone ? ` · ${order.customerPhone}` : ''}</p>
                  {order.customerAddress && (
                    <p className="small" style={{ marginTop: 6 }}>
                      <span className="muted">Deliver to: </span>{order.customerAddress}
                    </p>
                  )}
                  <div className="order-items">
                    {order.items.map((item) => (
                      <div key={item.productId} className="cart-item" style={{ padding: '6px 0' }}>
                        <span className="small">{item.name} × {item.quantity}</span>
                        <span className="small">₦{(item.salePrice * item.quantity).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                  <div className="cart-total" style={{ marginTop: 8 }}>
                    <span>Total</span>
                    <span className="cart-total-amount">₦{order.total.toLocaleString()}</span>
                  </div>
                </div>
                <div className="order-card-actions">
                  {order.status === 'paid' && (
                    <button
                      type="button"
                      className="btn btn-primary btn-block"
                      disabled={actioning === order.orderId}
                      onClick={() => handleFulfill(order.orderId)}
                    >
                      <Sparkles />
                      {actioning === order.orderId ? 'Updating…' : 'Mark as Fulfilled'}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-danger btn-block"
                    disabled={deletingId === order.orderId}
                    onClick={() => void handleDelete(order.orderId)}
                  >
                    {deletingId === order.orderId ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </div>
  )
}
