import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { loginAsAdmin } from '../../lib/auth'
import { Button, Card, Field, Input } from '../../components/ui'

export function Setup() {
  const navigate = useNavigate()
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Verification step
  const [code, setCode] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [verified, setVerified] = useState(false)

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/auth/2fa/setup', { method: 'POST' })
        if (!res.ok) {
          const body = await res.json() as { error?: string }
          setError(body.error ?? 'Failed to generate authenticator setup')
          setLoading(false)
          return
        }
        const data = await res.json() as { qrDataUrl: string; secret: string }
        setQrDataUrl(data.qrDataUrl)
      } catch {
        setError('Could not reach the server.')
      }
      setLoading(false)
    }
    load()
  }, [])

  async function handleVerify(e: FormEvent) {
    e.preventDefault()
    setVerifying(true)
    setError('')
    const ok = await loginAsAdmin(code)
    setVerifying(false)
    if (ok) {
      setVerified(true)
    } else {
      setError('Invalid code. Make sure you scanned the QR code correctly.')
    }
  }

  if (verified) {
    return (
      <main className="container page" style={{ maxWidth: 480 }}>
        <Card title="Setup Complete" subtitle="Your authenticator is configured.">
          <p style={{ marginBottom: 16 }}>
            You can now sign in at <a href="/admin">/admin</a> using the 6-digit code from your authenticator app.
          </p>
          <Button onClick={() => navigate('/admin/clients', { replace: true })}>
            Go to Admin
          </Button>
        </Card>
      </main>
    )
  }

  return (
    <main className="container page" style={{ maxWidth: 480 }}>
      <Card title="Set Up Google Authenticator" subtitle="Scan the QR code below with your authenticator app.">
        {loading && <p>Loading…</p>}

        {error && <div className="alert alert-danger">{error}</div>}

        {!loading && qrDataUrl && (
          <>
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <img
                src={qrDataUrl}
                alt="Scan this QR code with Google Authenticator"
                style={{ width: 220, height: 220, borderRadius: 12, border: '1px solid var(--color-border)' }}
              />
            </div>

            <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: 4 }}>
              <strong>Steps:</strong>
            </p>
            <ol style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: 20, paddingLeft: 20 }}>
              <li>Open <strong>Google Authenticator</strong> on your phone</li>
              <li>Tap the <strong>+</strong> button → <strong>Scan a QR code</strong></li>
              <li>Point your camera at the QR code above</li>
              <li>Enter the 6-digit code below to verify</li>
            </ol>

            <form onSubmit={handleVerify}>
              <Field label="Enter the 6-digit code from your authenticator">
                <Input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="000000"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  style={{ textAlign: 'center', fontSize: '1.5rem', letterSpacing: '0.4em', fontVariantNumeric: 'tabular-nums' }}
                />
              </Field>
              <Button type="submit" className="btn-block" disabled={verifying || code.length !== 6}>
                {verifying ? 'Verifying…' : 'Verify & Complete Setup'}
              </Button>
            </form>
          </>
        )}
      </Card>
    </main>
  )
}
