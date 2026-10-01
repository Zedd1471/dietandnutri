import { useState } from 'react'
import type { FormEvent } from 'react'
import { regenerate2FA, confirmRegenerate2FA, disable2FA, type RegenerateResult } from '../../lib/auth'
import { Button, Card, Field, Input } from '../../components/ui'

export function Settings() {
  return (
    <main className="container page">
      <h1 style={{ marginBottom: 32 }}>Settings</h1>
      <SecuritySection />
    </main>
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
