import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { loginAsAdmin } from '../../lib/auth'
import { Card, Field, Input } from '../../components/ui'

export function AdminLogin() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/admin/clients'
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (submitting || code.length !== 6) return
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
            <Input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              maxLength={6}
              value={code}
              onChange={handleChange}
              style={{ textAlign: 'center', fontSize: '1.5rem', letterSpacing: '0.4em', fontVariantNumeric: 'tabular-nums' }}
            />
          </Field>
          {error && <div className="alert alert-danger">{error}</div>}
        </form>
      </Card>
    </main>
  )
}
