import { useState } from 'react'
import type { FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { loginAsAdmin } from '../../lib/auth'
import { Button, Card, Field, Input } from '../../components/ui'

export function AdminLogin() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/admin/clients'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    const ok = await loginAsAdmin(email, password)
    setSubmitting(false)
    if (ok) {
      navigate(from, { replace: true })
    } else {
      setError('Invalid credentials. Use the clinician account provisioned for your team.')
    }
  }

  return (
    <main className="container page" style={{ maxWidth: 440 }}>
      <Card title="Clinician Sign In" subtitle="OAuth SSO is the production path. This sandbox accepts the seeded clinician account.">
        <form onSubmit={handleSubmit} noValidate>
          <Field label="Email">
            <Input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="Password">
            <Input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          {error && <div className="alert alert-danger">{error}</div>}
          <Button type="submit" className="btn-block" style={{ marginTop: 8 }} disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
        <div className="alert alert-info" style={{ marginTop: 16 }}>
          Sandbox credentials — clinician@dietnutriplus.com / dietplus-admin
        </div>
      </Card>
    </main>
  )
}
