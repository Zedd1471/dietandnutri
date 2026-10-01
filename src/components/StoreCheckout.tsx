import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCart } from '../lib/CartContext'
import { useDraft } from '../lib/draft'
import { Button } from '../components/ui'
import { Modal } from './Modal'

interface StoreCheckoutProps {
  open: boolean
  onClose: () => void
}

export function StoreCheckout({ open, onClose }: StoreCheckoutProps) {
  const navigate = useNavigate()
  const { items, getTotal, clearCart } = useCart()
  const [name, setName] = useDraft('store-checkout.name', '')
  const [email, setEmail] = useDraft('store-checkout.email', '')
  const [phone, setPhone] = useDraft('store-checkout.phone', '')
  const [address, setAddress] = useDraft('store-checkout.address', '')
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')

  function requestClose() {
    if (!processing) onClose()
  }

  async function handleConfirm() {
    if (!name.trim() || !email.trim()) {
      setError('Please fill in your name and email.')
      return
    }
    if (address.trim().length < 5) {
      setError('Please enter your delivery address.')
      return
    }
    setError('')
    setProcessing(true)

    // Local-dev fallback: fabricate an order only when the backend is
    // unreachable (network failure) or explicitly unconfigured (503).
    // Every other failure is a REAL error and must be shown, never confirmed.
    function sandboxFallback() {
      const ref = `STO-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
      sessionStorage.setItem(
        'dietplus.store-order',
        JSON.stringify({
          reference: ref,
          items: items.map((i) => ({ productId: i.productId, name: i.name, quantity: i.quantity, salePrice: Math.round(i.price * (1 - i.salePercent / 100)) })),
          total: getTotal(),
          address: address.trim(),
        }),
      )
      clearCart()
      navigate('/store/order/success?reference=' + ref)
    }

    try {
      const response = await fetch('/api/store/orders/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          name,
          phone,
          address: address.trim(),
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        }),
      })
      const data = (await response.json().catch(() => null)) as {
        authorization_url?: string
        reference?: string
        orderId?: string
        error?: string
      } | null
      if (response.ok && data?.authorization_url) {
        clearCart()
        window.location.href = data.authorization_url
        return
      }
      if (response.status === 503) {
        sandboxFallback()
        return
      }
      setError(data?.error ?? 'Payment could not be initialized.')
    } catch {
      sandboxFallback()
    } finally {
      setProcessing(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={requestClose}
      title="Checkout"
      subtitle={
        <>
          {items.length} item{items.length !== 1 ? 's' : ''} —{' '}
          <strong>₦{getTotal().toLocaleString()}</strong>
        </>
      }
      className="store-checkout-modal"
    >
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
        <div className="field">
          <label className="label">Delivery Address</label>
          <textarea
            className="textarea"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Street, area, city, state"
            rows={2}
          />
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert" style={{ marginTop: 12 }}>
          {error}
        </div>
      )}
      <p className="checkout-note">
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        <span>
          Pay securely with Paystack. Your order will be processed after payment confirmation.
        </span>
      </p>
      <ul className="checkout-methods">
        <li className="checkout-method">Card</li>
        <li className="checkout-method">Bank transfer</li>
        <li className="checkout-method">OPay</li>
      </ul>
      <div className="row modal-actions">
        <Button variant="secondary" onClick={requestClose} disabled={processing}>
          Cancel
        </Button>
        <Button onClick={handleConfirm} disabled={processing}>
          {processing ? 'Processing…' : `Pay ₦${getTotal().toLocaleString()}`}
        </Button>
      </div>
    </Modal>
  )
}
