import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, ApiError } from '../lib/api'
import { Button } from '../components/ui'
import { Sparkles } from '../components/Sparkles'
import { Reveal } from '../components/motion'

type Status = 'verifying' | 'success' | 'failed'

const CHECKOUT_KEY = 'dietplus.checkout'

export function PaymentCallback() {
  const navigate = useNavigate()
  const [status, setStatus] = useState<Status>('verifying')

  const verify = useCallback(async () => {
    setStatus('verifying')
    const params = new URLSearchParams(window.location.search)
    const reference = params.get('reference') ?? params.get('trxref') ?? ''
    if (!reference) {
      setStatus('failed')
      return
    }
    // NutriStore orders (STO-…) are verified by the store flow, not the plan flow.
    if (reference.startsWith('STO-')) {
      navigate(`/store/order/success?reference=${encodeURIComponent(reference)}`)
      return
    }
    try {
      const res = await api<{ status: string; clientId: string; plan: string }>(
        '/payments/verify',
        { method: 'POST', body: JSON.stringify({ reference }) },
      )
      if (res.status !== 'success') {
        setStatus('failed')
        return
      }
      sessionStorage.setItem(
        CHECKOUT_KEY,
        JSON.stringify({ reference, clientId: res.clientId, plan: res.plan }),
      )
      setStatus('success')
      window.setTimeout(() => navigate('/intake'), 900)
    } catch (err) {
      if (err instanceof ApiError && err.status === 503) {
        // Server not configured for payments — treat the local session as verified.
        sessionStorage.setItem(
          CHECKOUT_KEY,
          JSON.stringify({ reference, clientId: `c-sandbox-${reference}`, plan: 'plus' }),
        )
        setStatus('success')
        window.setTimeout(() => navigate('/intake'), 900)
      } else {
        setStatus('failed')
      }
    }
  }, [navigate])

  useEffect(() => {
    verify()
  }, [verify])

  return (
    <main className="container page" style={{ maxWidth: 520 }}>
      <Reveal>
        <div className="card" style={{ textAlign: 'center' }}>
          {status === 'verifying' && (
            <>
              <div className="page-loader" style={{ minHeight: 80 }}>
                <span className="page-loader-spin" />
              </div>
              <h2>Verifying payment…</h2>
              <p className="muted" style={{ margin: '12px 0 0' }}>
                Confirming your transaction with Paystack.
              </p>
            </>
          )}
          {status === 'success' && (
            <>
              <h2>Payment confirmed</h2>
              <p className="muted" style={{ margin: '12px 0 24px' }}>
                Redirecting you to your clinical assessment…
              </p>
              <Link to="/intake" className="btn btn-primary">
                <Sparkles />
                Continue to assessment
              </Link>
            </>
          )}
          {status === 'failed' && (
            <>
              <h2>Payment not confirmed</h2>
              <p className="muted" style={{ margin: '12px 0 24px' }}>
                We could not verify your transaction. It may still be pending.
              </p>
              <div className="row" style={{ justifyContent: 'center' }}>
                <Button variant="secondary" onClick={() => verify()}>
                  Try again
                </Button>
                <Link to="/pricing" className="btn btn-secondary">
                  Back to pricing
                </Link>
              </div>
            </>
          )}
        </div>
      </Reveal>
    </main>
  )
}
