import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { loginAsAdmin } from '../../lib/auth'
import { Card, Field, Input } from '../../components/ui'

export function Setup() {
  const navigate = useNavigate()
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const formRef = useRef<HTMLFormElement>(null)

  // Verification step
  const [code, setCode] = useState('')
  const [status, setStatus] = useState<'idle' | 'verifying' | 'success'>('idle')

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
    if (status === 'verifying' || code.length !== 6) return
    setStatus('verifying')
    setError('')
    const ok = await loginAsAdmin(code)
    if (ok) {
      setStatus('success')
      setTimeout(() => navigate('/admin/overview', { replace: true }), 400)
    } else {
      setStatus('idle')
      setError('Invalid code. Make sure you scanned the QR code correctly.')
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value.replace(/\D/g, '').slice(0, 6)
    setCode(val)
    if (val.length === 6) {
      setTimeout(() => formRef.current?.requestSubmit(), 0)
    }
  }

  return (
    <main className="container page" style={{ maxWidth: 480 }}>
      <Card title="Set Up Google Authenticator" subtitle="Scan the QR code below with your authenticator app.">
        {loading && (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <span className="page-loader-spin" />
            <p style={{ marginTop: 12, color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>Generating QR code&hellip;</p>
          </div>
        )}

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
              <li>Tap the <strong>+</strong> button &rarr; <strong>Scan a QR code</strong></li>
              <li>Point your camera at the QR code above</li>
              <li>Enter the 6-digit code below to verify</li>
            </ol>

            <form ref={formRef} onSubmit={handleVerify}>
              <Field label="Enter the 6-digit code from your authenticator">
                <div style={{ position: 'relative' }}>
                  <Input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="000000"
                    maxLength={6}
                    value={code}
                    onChange={handleChange}
                    disabled={status === 'verifying' || status === 'success'}
                    style={{
                      textAlign: 'center',
                      fontSize: '1.5rem',
                      letterSpacing: '0.4em',
                      fontVariantNumeric: 'tabular-nums',
                      paddingRight: status === 'verifying' ? 48 : 13,
                      transition: 'border-color 0.2s, box-shadow 0.2s',
                      ...(status === 'success' ? { borderColor: 'var(--color-primary)', boxShadow: '0 0 0 3px rgba(74, 222, 128, 0.2)' } : {}),
                    }}
                  />
                  {status === 'verifying' && (
                    <span className="page-loader-spin" style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', width: 20, height: 20 }} />
                  )}
                  {status === 'success' && (
                    <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-primary)', fontSize: '1.2rem' }}>
                      &#10003;
                    </span>
                  )}
                </div>
              </Field>
              {status === 'verifying' && (
                <p style={{ textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '0.85rem', marginTop: 8 }}>
                  Verifying code&hellip;
                </p>
              )}
            </form>
          </>
        )}
      </Card>
    </main>
  )
}
