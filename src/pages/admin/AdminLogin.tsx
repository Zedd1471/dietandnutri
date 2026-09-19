import { useState } from 'react'
import type { FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { loginAsAdmin } from '../../lib/auth'
import { Button, Card, Field, Input } from '../../components/ui'

export function AdminLogin() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/admin/clients'
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    const ok = await loginAsAdmin(code)
    setSubmitting(false)
    if (ok) {
      navigate(from, { replace: true })
    } else {
      setError('Invalid or expired code. Check your authenticator app.')
    }
  }

  return (
    <main className="container page" style={{ maxWidth: 440 }}>
      <Card title="Admin Sign In" subtitle="Enter the 6-digit code from your authenticator app.">
        <form onSubmit={handleSubmit} noValidate>
          <Field label="Authenticator Code">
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
          {error && <div className="alert alert-danger">{error}</div>}
          <Button type="submit" className="btn-block" style={{ marginTop: 8 }} disabled={submitting || code.length !== 6}>
            {submitting ? 'Verifying…' : 'Sign in'}
          </Button>
        </form>
      </Card>
    </main>
  )
}
