import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { loginAsAdmin } from '../../lib/auth'
import { Card, Field, Input } from '../../components/ui'

export function AdminLogin() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/admin/overview'
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [status, setStatus] = useState<'idle' | 'verifying' | 'success'>('idle')
  const formRef = useRef<HTMLFormElement>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (status === 'verifying' || code.length !== 6) return
    setStatus('verifying')
    setError('')
    const ok = await loginAsAdmin(code)
    if (ok) {
      setStatus('success')
      setTimeout(() => navigate(from, { replace: true }), 400)
    } else {
      setStatus('idle')
      setError('Invalid or expired code. Check your authenticator app.')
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
    <main className="container page" style={{ maxWidth: 440 }}>
      <Card title="Admin Sign In" subtitle="Enter the 6-digit code from your authenticator app.">
        <form ref={formRef} onSubmit={handleSubmit} noValidate>
          <Field label="Authenticator Code">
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
          {error && <div className="alert alert-danger">{error}</div>}
        </form>
      </Card>
    </main>
  )
}
