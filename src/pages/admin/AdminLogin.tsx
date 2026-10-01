import { useLayoutEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent, KeyboardEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { loginAsAdmin } from '../../lib/auth'
import { Button, Card } from '../../components/ui'
import brandLogo from '../../assets/DN logo.png'

const CODE_LENGTH = 6
const EMPTY_CODE = Array.from({ length: CODE_LENGTH }, () => '')

export function AdminLogin() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/admin/overview'
  const [digits, setDigits] = useState<string[]>(EMPTY_CODE)
  const [error, setError] = useState('')
  const [status, setStatus] = useState<'idle' | 'verifying' | 'success'>('idle')
  const formRef = useRef<HTMLFormElement>(null)
  const inputsRef = useRef<Array<HTMLInputElement | null>>([])

  const code = digits.join('')
  const complete = code.length === CODE_LENGTH

  // Refocus the first box once inputs re-enable after a failed attempt.
  // Layout effect so focus lands in the same commit that re-enables the inputs.
  const prevStatus = useRef(status)
  useLayoutEffect(() => {
    if (prevStatus.current === 'verifying' && status === 'idle') {
      inputsRef.current[0]?.focus()
    }
    prevStatus.current = status
  }, [status])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (status !== 'idle' || !complete) return
    setStatus('verifying')
    setError('')
    const ok = await loginAsAdmin(code)
    if (ok) {
      setStatus('success')
      setTimeout(() => navigate(from, { replace: true }), 400)
    } else {
      setStatus('idle')
      setDigits(EMPTY_CODE)
      setError('Invalid or expired code. Check your authenticator app.')
    }
  }

  function commit(next: string[], focusIndex: number) {
    setDigits(next)
    inputsRef.current[focusIndex]?.focus()
    if (next.every((d) => d !== '')) {
      setTimeout(() => formRef.current?.requestSubmit(), 0)
    }
  }

  function handleChange(index: number, e: ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value.replace(/\D/g, '')
    if (!raw) {
      const next = [...digits]
      next[index] = ''
      setDigits(next)
      return
    }
    const next = [...digits]
    raw.split('').forEach((d, i) => {
      if (index + i < CODE_LENGTH) next[index + i] = d
    })
    commit(next, Math.min(index + raw.length, CODE_LENGTH - 1))
  }

  function handleKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !digits[index]) {
      e.preventDefault()
      const target = Math.max(index - 1, 0)
      inputsRef.current[target]?.focus()
      inputsRef.current[target]?.select()
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault()
      inputsRef.current[index - 1]?.focus()
      inputsRef.current[index - 1]?.select()
    } else if (e.key === 'ArrowRight' && index < CODE_LENGTH - 1) {
      e.preventDefault()
      inputsRef.current[index + 1]?.focus()
      inputsRef.current[index + 1]?.select()
    }
  }

  return (
    <main className="admin-auth">
      <Card className="auth-card">
        <header className="auth-head">
          <img src={brandLogo} alt="" className="auth-logo" />
          <h1>Admin Sign In</h1>
          <p className="muted">Enter the 6-digit code from your authenticator app.</p>
        </header>

        <form ref={formRef} onSubmit={handleSubmit} noValidate className="auth-form">
          <div
            className={`otp-group${status === 'success' ? ' is-success' : ''}`}
            role="group"
            aria-label="6-digit authenticator code"
          >
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(el) => {
                  inputsRef.current[i] = el
                }}
                className="otp-box"
                type="text"
                inputMode="numeric"
                autoComplete={i === 0 ? 'one-time-code' : 'off'}
                maxLength={CODE_LENGTH}
                aria-label={`Digit ${i + 1}`}
                value={d}
                data-filled={d ? 'true' : undefined}
                disabled={status !== 'idle'}
                onChange={(e) => handleChange(i, e)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                onFocus={(e) => e.target.select()}
              />
            ))}
          </div>

          <div className="auth-status-row">
            {status === 'verifying' && (
              <div className="auth-status" role="status">
                <span className="bounce-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <span>Verifying code&hellip;</span>
              </div>
            )}
            {status === 'success' && (
              <div className="auth-status auth-status-ok" role="status">
                <span className="auth-check" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                <span>Signed in &mdash; opening dashboard&hellip;</span>
              </div>
            )}
          </div>

          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}

          <Button type="submit" className="auth-submit" disabled={status !== 'idle' || !complete}>
            {status === 'verifying' ? 'Verifying…' : status === 'success' ? 'Signed in' : 'Sign in'}
          </Button>
        </form>

        <p className="auth-foot">
          <Link to="/">&larr; Diet &amp; NutriPlus website</Link>
        </p>
      </Card>
    </main>
  )
}
