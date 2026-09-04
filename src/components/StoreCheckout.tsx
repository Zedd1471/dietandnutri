import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCart } from '../lib/CartContext'
import { Button } from '../components/ui'

interface StoreCheckoutProps {
  onClose: () => void
}

export function StoreCheckout({ onClose }: StoreCheckoutProps) {
  const navigate = useNavigate()
  const { items, getTotal, clearCart } = useCart()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'paystack' | 'opay'>('paystack')
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function handleConfirm() {
    if (!name.trim() || !email.trim()) {
      setError('Please fill in your name and email.')
      return
    }
    setError('')
    setProcessing(true)

    try {
      const endpoint = paymentMethod === 'opay'
        ? '/api/store/orders/initialize'
        : '/api/store/orders/initialize'
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          name,
          phone,
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
          paymentMethod,
        }),
      })
      const data = (await response.json()) as {
        authorization_url?: string
        reference?: string
        orderId?: string
        error?: string
      }
      if (!response.ok || !data.authorization_url) {
        throw new Error(data.error ?? 'Payment could not be initialized.')
      }
      clearCart()
      window.location.href = data.authorization_url
      return
    } catch {
      const ref = `STO-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
      sessionStorage.setItem(
        'dietplus.store-order',
        JSON.stringify({
          reference: ref,
          items: items.map((i) => ({ productId: i.productId, name: i.name, quantity: i.quantity, salePrice: Math.round(i.price * (1 - i.salePercent / 100)) })),
          total: getTotal(),
        }),
      )
      clearCart()
      navigate('/store/order/success?reference=' + ref)
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="card store-checkout-modal" onClick={(e) => e.stopPropagation()}>
        <h3>Checkout</h3>
        <p className="muted small" style={{ marginTop: 8 }}>
          {items.length} item{items.length !== 1 ? 's' : ''} — ₦{getTotal().toLocaleString()}
        </p>

        <div className="checkout-form">
          <div className="field">
            <label className="label">Full Name</label>
            <input
              type="text"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jane Doe"
            />
          </div>
          <div className="field">
            <label className="label">Email</label>
            <input
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jane@example.com"
            />
          </div>
          <div className="field">
            <label className="label">Phone (optional)</label>
            <input
              type="tel"
              className="input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+234 801 234 5678"
            />
          </div>
        </div>

        <div style={{ marginTop: 16 }}>
          <span className="label">Payment method</span>
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button
              type="button"
              className={`btn ${paymentMethod === 'paystack' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1 }}
              onClick={() => setPaymentMethod('paystack')}
            >
              Paystack
            </button>
            <button
              type="button"
              className={`btn ${paymentMethod === 'opay' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1 }}
              onClick={() => setPaymentMethod('opay')}
            >
              OPay
            </button>
          </div>
        </div>

        {error && <div className="alert alert-danger" style={{ marginTop: 12 }}>{error}</div>}
        <div className="alert alert-info" style={{ marginTop: 16 }}>
          Pay securely online. Your order will be processed after payment confirmation.
        </div>
        <div className="row" style={{ marginTop: 20, justifyContent: 'flex-end' }}>
          <Button variant="secondary" onClick={onClose} disabled={processing}>
            Cancel
          </Button>
          <Button onClick={handleConfirm} disabled={processing}>
            {processing ? 'Processing…' : `Pay ₦${getTotal().toLocaleString()}`}
          </Button>
        </div>
      </div>
    </div>
  )
}
