import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PLANS } from '../lib/constants'
import type { PlanTier } from '../lib/types'
import { Button, Card, TiltCard } from '../components/ui'
import { Reveal, Stagger, StaggerItem } from '../components/motion'

interface CheckoutState {
  open: boolean
  plan: PlanTier
}

function PaystackModal({
  plan,
  onClose,
}: {
  plan: PlanTier
  onClose: () => void
}) {
  const navigate = useNavigate()
  const [processing, setProcessing] = useState(false)
  const [initError, setInitError] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'paystack' | 'opay'>('paystack')
  const selected = PLANS.find((p) => p.id === plan)!

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function handleConfirm() {
    setInitError('')
    setProcessing(true)

    try {
      const endpoint = paymentMethod === 'opay'
        ? '/api/payments/initialize-opay'
        : '/api/payments/initialize'
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: `checkout-${Date.now()}@dietnutriplus.com`, plan: selected.id }),
      })
      const data = (await response.json()) as {
        authorization_url?: string
        reference?: string
        error?: string
      }
      if (!response.ok || !data.authorization_url) {
        throw new Error(data.error ?? 'Payments are not configured on the server.')
      }
      window.location.href = data.authorization_url
      return
    } catch {
      const ref = `PSK-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
      sessionStorage.setItem(
        'dietplus.checkout',
        JSON.stringify({
          reference: ref,
          plan: selected.id,
          amount: selected.price,
          clientId: `c-sandbox-${ref.toLowerCase()}`,
        }),
      )
      navigate('/intake')
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(6, 24, 17, 0.6)',
        backdropFilter: 'blur(6px)',
        display: 'grid',
        placeItems: 'center',
        zIndex: 50,
        padding: 24,
      }}
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="card"
        style={{ maxWidth: 440, width: '100%' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3>Checkout</h3>
        <p className="muted small" style={{ marginTop: 8 }}>
          {selected.name} plan — ₦{selected.price.toLocaleString()}
        </p>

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


        {initError && <div className="alert alert-danger" style={{ marginTop: 12 }}>{initError}</div>}
        <div className="alert alert-info" style={{ marginTop: 16 }}>
          {paymentMethod === 'paystack'
            ? 'Pay securely with Paystack. After payment, you\u2019ll complete a short assessment to receive your plan.'
            : 'Pay securely with OPay. After payment, you\u2019ll complete a short assessment to receive your plan.'}
          {' '}When the server is not configured, this runs in sandbox mode.
        </div>
        <div className="row" style={{ marginTop: 20, justifyContent: 'flex-end' }}>
          <Button variant="secondary" onClick={onClose} disabled={processing}>
            Cancel
          </Button>
          <Button onClick={handleConfirm} disabled={processing}>
            {processing ? 'Processing…' : `Pay ₦${selected.price.toLocaleString()}`}
          </Button>
        </div>
      </div>
    </div>
  )
}

export function Pricing() {
  const [checkout, setCheckout] = useState<CheckoutState>({ open: false, plan: 'essential' })

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <main className="container page">
      <Reveal>
        <div className="section-title section-title-center">
          <h2>
            Select <span className="gradient-text-dark">your plan</span>
          </h2>
          <p className="muted">
            One-time payment via Paystack. After checkout, you&apos;ll complete a
            short clinical assessment.
          </p>
        </div>
      </Reveal>

      <Stagger className="grid grid-3" gap={0.12}>
        {PLANS.map((plan) => (
          <StaggerItem key={plan.id}>
            <TiltCard maxTilt={7}>
              <Card className={`${plan.featured ? 'plan-card featured' : ''} flat`}>
                {plan.featured && <span className="plan-tag">Most Popular</span>}
                <h3>{plan.name}</h3>
                <p className="muted small" style={{ marginTop: 6 }}>
                  {plan.description}
                </p>
                <div className="price" style={{ marginTop: 18 }}>
                  ₦{plan.price.toLocaleString()}
                </div>
                <ul className="plan-list">
                  {plan.features.map((feature) => (
                    <li key={feature}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 2 }}>
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  variant={plan.featured ? 'primary' : 'secondary'}
                  className="btn-block"
                  onClick={() => setCheckout({ open: true, plan: plan.id })}
                >
                  Select {plan.name}
                </Button>
              </Card>
            </TiltCard>
          </StaggerItem>
        ))}
      </Stagger>

      {checkout.open && (
        <PaystackModal
          plan={checkout.plan}
          onClose={() => setCheckout({ open: false, plan: 'essential' })}
        />
      )}
    </main>
  )
}
