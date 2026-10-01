import { useRef } from 'react'
import { Sparkles } from './Sparkles'
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  MouseEvent,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'

type ButtonVariant = 'primary' | 'secondary' | 'ghost'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
}

export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  const cls = `btn btn-${variant} ${className}`.trim()
  return (
    <button type={type} className={cls} {...props}>
      {variant === 'primary' && <Sparkles />}
      <span className="btn-label">{children}</span>
    </button>
  )
}

interface CardProps {
  children?: ReactNode
  className?: string
  title?: string
  subtitle?: string
  flat?: boolean
}

export function Card({ children, className = '', title, subtitle, flat }: CardProps) {
  return (
    <section className={`card ${flat ? 'flat' : ''} ${className}`.trim()}>
      <div className="card-inner">
        {title && (
          <div className="stack" style={{ marginBottom: 16 }}>
            <h3>{title}</h3>
            {subtitle && <p className="muted small">{subtitle}</p>}
          </div>
        )}
        {children}
      </div>
    </section>
  )
}

interface FieldProps {
  label: string
  hint?: string
  error?: string
  children: ReactNode
}

export function Field({ label, hint, error, children }: FieldProps) {
  return (
    <div className="field">
      <label className="label">{label}</label>
      {children}
      {hint && !error && <span className="hint">{hint}</span>}
      {error && <span className="error">{error}</span>}
    </div>
  )
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean
}

export function Input({ invalid, className = '', ...props }: InputProps) {
  return (
    <input
      className={`input ${className}`.trim()}
      aria-invalid={invalid || undefined}
      {...props}
    />
  )
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean
}

export function Textarea({ invalid, className = '', ...props }: TextareaProps) {
  return (
    <textarea
      className={`textarea ${className}`.trim()}
      aria-invalid={invalid || undefined}
      {...props}
    />
  )
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean
}

export function Select({ invalid, className = '', ...props }: SelectProps) {
  return (
    <select
      className={`select ${className}`.trim()}
      aria-invalid={invalid || undefined}
      {...props}
    />
  )
}

export function Badge({ children, tone }: { children: ReactNode; tone: 'success' | 'pending' | 'failed' }) {
  return <span className={`badge badge-${tone}`}>{children}</span>
}

interface TiltCardProps {
  children: ReactNode
  className?: string
  maxTilt?: number
}

export function TiltCard({ children, className = '', maxTilt = 9 }: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null)

  function handleMove(e: MouseEvent<HTMLDivElement>) {
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    el.style.setProperty('--rx', `${((0.5 - py) * maxTilt).toFixed(2)}deg`)
    el.style.setProperty('--ry', `${((px - 0.5) * maxTilt).toFixed(2)}deg`)
    el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`)
    el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`)
  }

  function handleLeave() {
    const el = ref.current
    if (!el) return
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
  }

  return (
    <div
      ref={ref}
      className={`tilt-card ${className}`.trim()}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
    >
      {children}
      <span className="tilt-glare" aria-hidden="true" />
    </div>
  )
}
