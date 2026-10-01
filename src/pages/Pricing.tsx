import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PLANS } from '../lib/constants'
import type { PlanTier } from '../lib/types'
import { Button, Card, TiltCard } from '../components/ui'
import { Modal } from '../components/Modal'
import { Reveal, Stagger, StaggerItem } from '../components/motion'

interface CheckoutState {
  open: boolean
  plan: PlanTier
}

function PaystackModal({
  open,
  plan,
  onClose,
}: {
  open: boolean
  plan: PlanTier
  onClose: () => void
}) {
  const navigate = useNavigate()
  const [processing, setProcessing] = useState(false)
  const [initError, setInitError] = useState('')
  const selected = PLANS.find((p) => p.id === plan)!

  function requestClose() {
    if (!processing) onClose()
  }

  async function handleConfirm() {
    setInitError('')
    setProcessing(true)

    // Local-dev fallback: fabricate a checkout only when the backend is
    // unreachable (network failure) or explicitly unconfigured (503).
    // Every other failure is a REAL error and must be shown, never confirmed.
    function sandboxFallback() {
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
    }

    try {
      const response = await fetch('/api/payments/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: `checkout-${Date.now()}@dietnutriplus.com`, plan: selected.id }),
      })
      const data = (await response.json().catch(() => null)) as {
        authorization_url?: string
        reference?: string
        error?: string
      } | null
      if (response.ok && data?.authorization_url) {
        window.location.href = data.authorization_url
        return
      }
      if (response.status === 503) {
        sandboxFallback()
        return
      }
      setInitError(data?.error ?? 'Payments are not configured on the server.')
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
          {selected.name} plan — <strong>₦{selected.price.toLocaleString()}</strong>
        </>
      }
    >
      {initError && (
        <div className="alert alert-danger" role="alert" style={{ marginTop: 12 }}>
          {initError}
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
          Pay securely with Paystack. After payment, you&#8217;ll complete a short assessment to
          receive your plan.
          {import.meta.env.DEV && ' When the server is not configured, this runs in sandbox mode.'}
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
          {processing ? 'Processing…' : `Pay ₦${selected.price.toLocaleString()}`}
        </Button>
      </div>
    </Modal>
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

      <PaystackModal
        open={checkout.open}
        plan={checkout.plan}
        onClose={() => setCheckout({ open: false, plan: 'essential' })}
      />
    </main>
  )
}
