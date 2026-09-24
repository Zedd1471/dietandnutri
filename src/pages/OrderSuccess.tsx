import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Reveal } from '../components/motion'
import { Sparkles } from '../components/Sparkles'

interface OrderItem {
  productId: string
  name: string
  quantity: number
  salePrice: number
}

interface OrderData {
  orderId: string
  total: number
  items: OrderItem[]
  customerAddress?: string
}

export function OrderSuccess() {
  const [searchParams] = useSearchParams()
  const reference = searchParams.get('reference') || searchParams.get('trxref')
  const [status, setStatus] = useState<'verifying' | 'success' | 'failed'>('verifying')
  const [order, setOrder] = useState<OrderData | null>(null)

  useEffect(() => {
    if (!reference) {
      setStatus('failed')
      return
    }

    const sandboxData = sessionStorage.getItem('dietplus.store-order')
    if (sandboxData) {
      const parsed = JSON.parse(sandboxData)
      setOrder({
        orderId: `ORD-sandbox-${reference.slice(-6)}`,
        total: parsed.total,
        items: parsed.items,
        customerAddress: parsed.address,
      })
      setStatus('success')
      sessionStorage.removeItem('dietplus.store-order')
      return
    }

    fetch('/api/store/orders/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.status === 'paid') {
          setOrder({ orderId: data.orderId, total: data.total, items: data.items, customerAddress: data.customerAddress })
          setStatus('success')
        } else {
          setStatus('failed')
        }
      })
      .catch(() => {
        // Sandbox checkout data is handled above — reaching here means a real
        // failure, which must never display as a confirmed order.
        setStatus('failed')
      })
  }, [reference])

  if (status === 'verifying') {
    return (
      <main className="container page" style={{ textAlign: 'center', paddingTop: 80 }}>
        <div className="page-loader" role="status" aria-label="Verifying payment">
          <span className="page-loader-spin" />
        </div>
        <p className="muted" style={{ marginTop: 16 }}>Verifying your payment…</p>
      </main>
    )
  }

  if (status === 'failed') {
    return (
      <main className="container page" style={{ textAlign: 'center', paddingTop: 80 }}>
        <Reveal>
          <h2>Payment Failed</h2>
          <p className="muted" style={{ marginTop: 12 }}>
            We couldn&apos;t verify your payment. Please try again.
          </p>
          <Link to="/store" className="btn btn-primary" style={{ marginTop: 24 }}>
            <Sparkles />
            Back to Store
          </Link>
        </Reveal>
      </main>
    )
  }

  return (
    <main className="container page" style={{ textAlign: 'center', paddingTop: 80 }}>
      <Reveal>
        <div className="success-icon">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
          </svg>
        </div>
        <h2 style={{ marginTop: 16 }}>Order Confirmed!</h2>
        <p className="muted" style={{ marginTop: 12 }}>
          Thank you for your purchase. Your order is being processed.
        </p>
        {order && (
          <div className="card" style={{ maxWidth: 480, margin: '24px auto', textAlign: 'left' }}>
            <p className="small muted">Order ID: {order.orderId}</p>
            {order.items.length > 0 && (
              <div style={{ marginTop: 12 }}>
                {order.items.map((item) => (
                  <div key={item.productId} className="cart-item" style={{ padding: '8px 0' }}>
                    <span>{item.name} × {item.quantity}</span>
                    <span>₦{(item.salePrice * item.quantity).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
            {order.total > 0 && (
              <div className="cart-total" style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border-color)' }}>
                <span>Total</span>
                <span className="cart-total-amount">₦{order.total.toLocaleString()}</span>
              </div>
            )}
            {order.customerAddress && (
              <p className="small muted" style={{ marginTop: 12 }}>
                Deliver to: {order.customerAddress}
              </p>
            )}
          </div>
        )}
        <Link to="/store" className="btn btn-primary" style={{ marginTop: 24 }}>
          <Sparkles />
          Continue Shopping
        </Link>
      </Reveal>
    </main>
  )
}
