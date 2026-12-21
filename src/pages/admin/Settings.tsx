import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { regenerate2FA, confirmRegenerate2FA, disable2FA, type RegenerateResult } from '../../lib/auth'
import { api } from '../../lib/api'
import { PLANS } from '../../lib/constants'
import type { Plan, PlanTier } from '../../lib/types'
import { Button, Card, Field, Input } from '../../components/ui'

export function Settings() {
  return (
    <main className="container page">
      <h1 style={{ marginBottom: 32 }}>Settings</h1>
      <div className="stack" style={{ gap: 24 }}>
        <PlanPricingSection />
        <SecuritySection />
      </div>
    </main>
  )
}

interface PlanDraft {
  price: string
  discountPercent: string
  discountLabel: string
}

function PlanPricingSection() {
  const [plans, setPlans] = useState<Plan[]>(PLANS)
  const [drafts, setDrafts] = useState<Record<PlanTier, PlanDraft>>(() =>
    Object.fromEntries(
      PLANS.map((p) => [
        p.id,
        { price: String(p.price), discountPercent: String(p.discountPercent ?? 0), discountLabel: p.discountLabel ?? '' },
      ]),
    ) as Record<PlanTier, PlanDraft>,
  )
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState<PlanTier | null>(null)
  const [status, setStatus] = useState<Record<string, { type: 'ok' | 'err'; text: string }>>({})

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const res = await api<{ plans: Plan[] }>('/admin/plans')
        if (!active || !Array.isArray(res.plans)) return
        setPlans(res.plans)
        setDrafts(
          Object.fromEntries(
            res.plans.map((p) => [
              p.id,
              {
                price: String(p.price),
                discountPercent: String(p.discountPercent ?? 0),
                discountLabel: p.discountLabel ?? '',
              },
            ]),
          ) as Record<PlanTier, PlanDraft>,
        )
      } catch {
        // Keep defaults if offline
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  function updateDraft(id: PlanTier, patch: Partial<PlanDraft>) {
    setDrafts((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }))
    setStatus((prev) => {
      if (!prev[id]) return prev
      const next = { ...prev }
      delete next[id]
      return next
    })
  }

  async function savePlan(plan: Plan, override?: { price?: number; discountPercent?: number; discountLabel?: string }) {
    const d = drafts[plan.id]
    const price = override?.price ?? Math.round(Number(d.price))
    const discountPercent = override?.discountPercent ?? Math.round(Number(d.discountPercent || '0'))
    const discountLabel = (override?.discountLabel ?? d.discountLabel).trim()

    if (!Number.isFinite(price) || price < 100) {
      setStatus((prev) => ({ ...prev, [plan.id]: { type: 'err', text: 'Base price must be at least ₦100.' } }))
      return
    }
    if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 99) {
      setStatus((prev) => ({ ...prev, [plan.id]: { type: 'err', text: 'Discount must be between 0% and 99%.' } }))
      return
    }
    const finalPrice = Math.round(price * (1 - discountPercent / 100))
    if (finalPrice < 100) {
      setStatus((prev) => ({ ...prev, [plan.id]: { type: 'err', text: 'Final discounted price must be at least ₦100.' } }))
      return
    }

    setSavingId(plan.id)
    try {
      const res = await api<{ plan: Plan }>(`/admin/plans/${plan.id}`, {
        method: 'PUT',
        body: JSON.stringify({ price, discountPercent, discountLabel }),
      })
      setPlans((prev) => prev.map((p) => (p.id === plan.id ? res.plan : p)))
      setDrafts((prev) => ({
        ...prev,
        [plan.id]: {
          price: String(res.plan.price),
          discountPercent: String(res.plan.discountPercent ?? 0),
          discountLabel: res.plan.discountLabel ?? '',
        },
      }))
      setStatus((prev) => ({ ...prev, [plan.id]: { type: 'ok', text: 'Saved — live on Pricing & Paystack.' } }))
    } catch (err) {
      setStatus((prev) => ({
        ...prev,
        [plan.id]: { type: 'err', text: err instanceof Error ? err.message : 'Could not update plan.' },
      }))
    } finally {
      setSavingId(null)
    }
  }

  return (
    <Card
      title="Plan Pricing & Discounts"
      subtitle="Update base prices or run percentage discounts on meal plans. Changes apply immediately to the public Pricing page and Paystack checkout."
    >
      {loading ? (
        <p className="muted small">Loading plan pricing…</p>
      ) : (
        <div className="pricing-admin-grid">
          {plans.map((plan) => {
            const d = drafts[plan.id] ?? { price: String(plan.price), discountPercent: '0', discountLabel: '' }
            const parsedPrice = Math.max(0, Math.round(Number(d.price) || 0))
            const parsedDiscount = Math.min(99, Math.max(0, Math.round(Number(d.discountPercent) || 0)))
            const finalPrice = Math.round(parsedPrice * (1 - parsedDiscount / 100))
            const savings = parsedPrice - finalPrice
            const isSaving = savingId === plan.id
            const msg = status[plan.id]

            return (
              <div key={plan.id} className="pricing-admin-card">
                <div className="row-between" style={{ marginBottom: 10 }}>
                  <strong>{plan.name}</strong>
                  {parsedDiscount > 0 && (
                    <span className="plan-discount-badge">
                      {d.discountLabel.trim() || `${parsedDiscount}% OFF`}
                    </span>
                  )}
                </div>

                <Field label="Base price (₦)">
                  <Input
                    type="number"
                    min={100}
                    step={500}
                    value={d.price}
                    onChange={(e) => updateDraft(plan.id, { price: e.target.value })}
                  />
                </Field>

                <Field label="Discount (%)">
                  <Input
                    type="number"
                    min={0}
                    max={99}
                    step={1}
                    value={d.discountPercent}
                    onChange={(e) => updateDraft(plan.id, { discountPercent: e.target.value })}
                  />
                </Field>

                <Field label="Promo badge label (optional)">
                  <Input
                    type="text"
                    maxLength={40}
                    placeholder={parsedDiscount > 0 ? `${parsedDiscount}% OFF` : 'e.g. Launch Offer'}
                    value={d.discountLabel}
                    onChange={(e) => updateDraft(plan.id, { discountLabel: e.target.value })}
                  />
                </Field>

                <div className="pricing-admin-preview">
                  <span className="muted small">Checkout price</span>
                  <div>
                    {parsedDiscount > 0 && (
                      <span className="plan-price-original" style={{ marginRight: 8 }}>
                        ₦{parsedPrice.toLocaleString()}
                      </span>
                    )}
                    <strong>₦{finalPrice.toLocaleString()}</strong>
                  </div>
                  {savings > 0 && (
                    <span className="small" style={{ color: 'var(--color-primary)' }}>
                      Client saves ₦{savings.toLocaleString()}
                    </span>
                  )}
                </div>

                {msg && (
                  <p
                    className="small"
                    style={{
                      marginTop: 8,
                      color: msg.type === 'err' ? 'var(--color-danger, #dc2626)' : 'var(--color-primary)',
                    }}
                  >
                    {msg.text}
                  </p>
                )}

                <div className="row" style={{ gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                  <Button onClick={() => savePlan(plan)} disabled={isSaving}>
                    {isSaving ? 'Saving…' : 'Save'}
                  </Button>
                  {(plan.discountPercent ?? 0) > 0 && (
                    <Button
                      variant="ghost"
                      disabled={isSaving}
                      onClick={() => savePlan(plan, { discountPercent: 0, discountLabel: '' })}
                    >
                      Clear discount
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}

function SecuritySection() {
  const [showRegenerate, setShowRegenerate] = useState(false)
  const [showDisable, setShowDisable] = useState(false)

  return (
    <Card title="Security" subtitle="Manage your authenticator app.">
      <p style={{ marginBottom: 16, color: 'var(--color-text-muted)' }}>
        Your admin account is protected with Google Authenticator.
      </p>

      {!showRegenerate && !showDisable && (
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Button onClick={() => setShowRegenerate(true)}>Regenerate Authenticator</Button>
          <Button variant="ghost" onClick={() => setShowDisable(true)}>Disable 2FA</Button>
        </div>
      )}

      {showRegenerate && (
        <RegenerateForm onCancel={() => setShowRegenerate(false)} />
      )}

      {showDisable && (
        <DisableForm onCancel={() => setShowDisable(false)} />
      )}
    </Card>
  )
}

function RegenerateForm({ onCancel }: { onCancel: () => void }) {
  const [code, setCode] = useState('')
  const [result, setResult] = useState<RegenerateResult | null>(null)
  const [confirmCode, setConfirmCode] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [activated, setActivated] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const res = await regenerate2FA(code)
    setLoading(false)
    if (res) {
      setResult(res)
    } else {
      setError('Invalid code. Check your current authenticator.')
    }
  }

  async function handleConfirm(e: FormEvent) {
    e.preventDefault()
    if (confirming || confirmCode.length !== 6) return
    setConfirming(true)
    setError('')
    const ok = await confirmRegenerate2FA(confirmCode)
    setConfirming(false)
    if (ok) {
      setActivated(true)
    } else {
      setError('Invalid code. Use a code from the NEW authenticator (the QR above).')
    }
  }

  if (activated) {
    return (
      <div>
        <div className="alert alert-info" style={{ marginBottom: 16 }}>
          New authenticator activated. Codes from your old authenticator no longer
          work — you can remove that entry from your app.
        </div>
        <Button onClick={onCancel}>Done</Button>
      </div>
    )
  }

  if (result) {
    return (
      <div>
        <div className="alert alert-info" style={{ marginBottom: 16 }}>
          Scan this QR code with Google Authenticator, then enter the new code
          below to activate it. <strong>Your current authenticator keeps working
          until you confirm</strong> — if you close this page, nothing changes.
        </div>
        <div style={{ background: '#fff', borderRadius: 8, padding: 16, display: 'inline-block', marginBottom: 16 }}>
          <img src={result.qrDataUrl} alt="QR Code" style={{ width: 200, height: 200 }} />
        </div>
        <div style={{ marginTop: 8 }}>
          <p className="muted small">Manual key: <code>{result.secret}</code></p>
        </div>
        <form onSubmit={handleConfirm}>
          <Field label="Code from the new authenticator">
            <Input
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="000000"
              value={confirmCode}
              onChange={(e) => setConfirmCode(e.target.value.replace(/\D/g, ''))}
              style={{ textAlign: 'center', letterSpacing: '0.3em', fontVariantNumeric: 'tabular-nums' }}
            />
          </Field>
          {error && <div className="alert alert-danger">{error}</div>}
          <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
            <Button type="submit" disabled={confirming || confirmCode.length !== 6}>
              {confirming ? 'Confirming…' : 'Confirm & Activate'}
            </Button>
            <Button variant="ghost" onClick={onCancel} type="button">Cancel</Button>
          </div>
        </form>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit}>
      <p style={{ marginBottom: 12, color: 'var(--color-text-muted)' }}>
        Enter the code from your current authenticator to generate a new one.
      </p>
      <Field label="Current Authenticator Code">
        <Input
          type="text"
          inputMode="numeric"
          maxLength={6}
          placeholder="000000"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          style={{ textAlign: 'center', letterSpacing: '0.3em', fontVariantNumeric: 'tabular-nums' }}
        />
      </Field>
      {error && <div className="alert alert-danger">{error}</div>}
      <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
        <Button type="submit" disabled={loading || code.length !== 6}>
          {loading ? 'Verifying…' : 'Regenerate'}
        </Button>
        <Button variant="ghost" onClick={onCancel} type="button">Cancel</Button>
      </div>
    </form>
  )
}

function DisableForm({ onCancel }: { onCancel: () => void }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const ok = await disable2FA(code)
    setLoading(false)
    if (ok) {
      setSuccess(true)
    } else {
      setError('Invalid code. Check your authenticator.')
    }
  }

  if (success) {
    return (
      <div>
        <div className="alert alert-info" style={{ marginBottom: 16 }}>
          2FA has been disabled. You can set it up again by visiting{' '}
          <code>/admin/setup</code>.
        </div>
        <Button onClick={onCancel}>Done</Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit}>
      <p style={{ marginBottom: 12, color: 'var(--color-danger)' }}>
        Warning: Disabling 2FA will remove your authenticator protection.
      </p>
      <Field label="Authenticator Code">
        <Input
          type="text"
          inputMode="numeric"
          maxLength={6}
          placeholder="000000"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          style={{ textAlign: 'center', letterSpacing: '0.3em', fontVariantNumeric: 'tabular-nums' }}
        />
      </Field>
      {error && <div className="alert alert-danger">{error}</div>}
      <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
        <Button type="submit" disabled={loading || code.length !== 6}>
          {loading ? 'Verifying…' : 'Disable 2FA'}
        </Button>
        <Button variant="ghost" onClick={onCancel} type="button">Cancel</Button>
      </div>
    </form>
  )
}
