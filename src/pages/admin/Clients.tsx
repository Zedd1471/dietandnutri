import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { getMockClients, normalizeClientRecords, type ClientRecord } from '../../lib/store'
import { api, ApiError } from '../../lib/api'
import { Badge, Button, Card, Field, Input } from '../../components/ui'
import { Modal } from '../../components/Modal'

const DEFAULT_EMAIL_SUBJECT = 'Your Personalised Nutrition Plan - Diet & NutriPlus'

function buildDefaultEmailMessage(fullName: string): string {
  const firstName = fullName.trim().split(/\s+/)[0] || 'there'
  return [
    `Hello ${firstName},`,
    '',
    'Please find attached your personalised 7-day nutrition plan prepared based on your clinical nutrition assessment.',
    '',
    'Kindly review the meal schedule alongside the dietary guidelines and clinical directives included in the document. If you experience any challenges or have questions regarding food substitutions or portions, please reply directly to this email or contact me on WhatsApp so we can support you promptly.',
    '',
    'Warm regards,',
  ].join('\n')
}

function ClientSkeleton() {
  return (
    <div className="card flat client-card" style={{ opacity: 0.6 }}>
      <div className="client-top">
        <div className="client-identity">
          <div style={{ width: 140, height: 16, borderRadius: 4, background: 'var(--color-border)', marginBottom: 6 }} />
          <div style={{ width: 200, height: 12, borderRadius: 4, background: 'var(--color-border)' }} />
        </div>
        <div style={{ width: 80, height: 32, borderRadius: 6, background: 'var(--color-border)' }} />
      </div>
      <div className="client-meta">
        <div style={{ width: 60, height: 22, borderRadius: 999, background: 'var(--color-border)' }} />
        <div style={{ width: 72, height: 22, borderRadius: 999, background: 'var(--color-border)' }} />
        <div style={{ width: 68, height: 22, borderRadius: 999, background: 'var(--color-border)' }} />
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <div style={{ textAlign: 'center', padding: '64px 24px' }}>
      <div style={{ fontSize: '2.5rem', marginBottom: 12, opacity: 0.4 }}>&#128100;</div>
      <h3 style={{ marginBottom: 8 }}>No clients yet</h3>
      <p className="muted" style={{ maxWidth: 360, margin: '0 auto' }}>
        Clients will appear here once they submit an intake form and complete payment.
      </p>
    </div>
  )
}

export function Clients() {
  const [searchParams] = useSearchParams()
  const [records, setRecords] = useState<ClientRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [sandbox, setSandbox] = useState(false)
  const [search, setSearch] = useState(() => searchParams.get('q') ?? '')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [clearing, setClearing] = useState(false)
  const [error, setError] = useState('')
  const [emailTarget, setEmailTarget] = useState<ClientRecord | null>(null)
  const [emailSubject, setEmailSubject] = useState(DEFAULT_EMAIL_SUBJECT)
  const [emailMessage, setEmailMessage] = useState('')
  const [sendingEmail, setSendingEmail] = useState(false)
  const [emailStatus, setEmailStatus] = useState<{
    type: 'ok' | 'err'
    text: string
    to?: string
    filename?: string
  } | null>(null)

  function openEmailModal(record: ClientRecord) {
    setEmailTarget(record)
    setEmailSubject(DEFAULT_EMAIL_SUBJECT)
    setEmailMessage(buildDefaultEmailMessage(record.client.fullName))
    setEmailStatus(null)
  }

  function closeEmailModal() {
    if (sendingEmail) return
    setEmailTarget(null)
    setEmailStatus(null)
  }

  async function handleSendEmail() {
    if (!emailTarget) return
    if (!emailSubject.trim() || !emailMessage.trim()) {
      setEmailStatus({ type: 'err', text: 'Subject and message are required.' })
      return
    }
    setSendingEmail(true)
    setEmailStatus(null)
    try {
      const res = await api<{ ok: boolean; to: string; filename: string }>(
        `/admin/clients/${emailTarget.client.clientId}/email-plan`,
        {
          method: 'POST',
          body: JSON.stringify({
            subject: emailSubject.trim(),
            message: emailMessage.trim(),
          }),
        },
      )
      setEmailStatus({
        type: 'ok',
        text: `Sent to ${res.to} with ${res.filename} attached.`,
        to: res.to,
        filename: res.filename,
      })
    } catch (err) {
      setEmailStatus({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not send email.',
      })
    } finally {
      setSendingEmail(false)
    }
  }

  useEffect(() => {
    const q = searchParams.get('q')
    if (q !== null) setSearch(q)
  }, [searchParams])

  const load = useCallback(async (initial = false) => {
    if (initial) setLoading(true)
    try {
      const res = await api<{ records: ClientRecord[] }>('/admin/clients')
      setRecords(normalizeClientRecords(res.records))
      setSandbox(false)
    } catch {
      setRecords(normalizeClientRecords(getMockClients()))
      setSandbox(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load(true)
  }, [load])

  async function handleDelete(clientId: string, name: string) {
    if (!confirm(`Delete ${name} and all linked records (payment, assessment, plan)? This cannot be undone.`)) {
      return
    }
    setError('')
    setDeletingId(clientId)
    try {
      if (sandbox) {
        setRecords((prev) => prev.filter((r) => r.client.clientId !== clientId))
        return
      }
      await api(`/admin/clients/${clientId}`, { method: 'DELETE' })
      await load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete this client.')
    } finally {
      setDeletingId(null)
    }
  }

  async function handleClearAll() {
    if (!confirm('Delete ALL clients and linked records (payments, assessments, plans)? This cannot be undone.')) {
      return
    }
    if (!confirm('Second confirm: permanently clear the ENTIRE client registry?')) return
    setError('')
    setClearing(true)
    try {
      if (sandbox) {
        setRecords([])
        return
      }
      await api('/admin/clients', {
        method: 'DELETE',
        body: JSON.stringify({ confirm: 'DELETE' }),
      })
      await load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not clear client data.')
    } finally {
      setClearing(false)
    }
  }

  const filtered = useMemo(() => {
    if (!search.trim()) return records
    const q = search.toLowerCase()
    return records.filter(
      (r) =>
        r.client.fullName.toLowerCase().includes(q) ||
        r.client.email.toLowerCase().includes(q),
    )
  }, [records, search])

  const success = records.filter((r) => r.transaction?.status === 'success')
  const built = records.filter((r) => r.plan)

  return (
    <div>
      <div className="section-title row-between">
        <div>
          <h2>Client Registry</h2>
          <p className="muted">Sorted by payment confirmation and pending assessments.</p>
        </div>
        {!loading && records.length > 0 && (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            disabled={clearing}
            onClick={() => void handleClearAll()}
          >
            {clearing ? 'Clearing…' : 'Clear all data'}
          </button>
        )}
      </div>

      {error && (
        <div className="alert alert-danger" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}

      {sandbox && (
        <div className="alert alert-info" style={{ marginBottom: 20 }}>
          Live database not connected — showing the sample registry. Start the API server
          (npm run dev:server) with MONGODB_URI set to see real records.
        </div>
      )}

      <div className="grid grid-3" style={{ marginBottom: 24 }}>
        <Card className="stagger-item">
          <div className="muted small">Active clients</div>
          <div className="stat">{loading ? '…' : records.length}</div>
        </Card>
        <Card className="stagger-item">
          <div className="muted small">Payments confirmed</div>
          <div className="stat">{loading ? '…' : success.length}</div>
        </Card>
        <Card className="stagger-item">
          <div className="muted small">Plans built</div>
          <div className="stat">{loading ? '…' : built.length}</div>
        </Card>
      </div>

      {!loading && records.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <Input
            type="text"
            placeholder="Search by name or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ maxWidth: 320 }}
          />
        </div>
      )}

      <div className="client-list">
        {loading ? (
          <>
            <ClientSkeleton />
            <ClientSkeleton />
            <ClientSkeleton />
          </>
        ) : filtered.length === 0 ? (
          search ? (
            <div style={{ textAlign: 'center', padding: '48px 24px' }}>
              <p className="muted">No clients match &ldquo;{search}&rdquo;</p>
            </div>
          ) : (
            <EmptyState />
          )
        ) : (
          filtered.map((r) => (
            <Card key={r.client.clientId} flat className="client-card stagger-item">
              <div className="client-top">
                <div className="client-identity">
                  <strong>{r.client.fullName}</strong>
                  <div className="muted small">{r.client.email}</div>
                </div>
                <div className="row" style={{ gap: 8, flexShrink: 0, flexWrap: 'wrap' }}>
                  {r.plan && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => openEmailModal(r)}
                    >
                      Email plan
                    </button>
                  )}
                  <Link to={`/admin/build/${r.client.clientId}`} className="btn btn-secondary btn-sm">
                    Build plan
                  </Link>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={deletingId === r.client.clientId}
                    onClick={() => void handleDelete(r.client.clientId, r.client.fullName)}
                  >
                    {deletingId === r.client.clientId ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </div>
              <div className="client-meta">
                {r.transaction ? (
                  <Badge tone={r.transaction.status}>
                    {r.transaction.status} · ₦{r.transaction.amount.toLocaleString()}
                  </Badge>
                ) : (
                  <Badge tone="pending">no payment</Badge>
                )}
                {r.assessment?.completed ? (
                  <Badge tone="success">assessed</Badge>
                ) : (
                  <Badge tone="pending">no assessment</Badge>
                )}
                {r.plan ? (
                  <Badge tone="success">plan built</Badge>
                ) : (
                  <Badge tone="pending">no plan</Badge>
                )}
              </div>
            </Card>
          ))
        )}
      </div>

      <Modal
        open={!!emailTarget}
        onClose={closeEmailModal}
        title={emailStatus?.type === 'ok' ? 'Email Sent' : 'Email Meal Plan'}
        subtitle={
          emailTarget
            ? `To: ${emailTarget.client.fullName} <${emailTarget.client.email}>`
            : undefined
        }
        className="email-plan-modal"
      >
        {emailStatus?.type === 'ok' ? (
          <>
            <motion.div
              className="email-sent-confirmation"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <motion.div
                className="email-sent-badge"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 360, damping: 22, delay: 0.04 }}
                aria-hidden="true"
              >
                <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
                  <motion.path
                    d="M5 13l4 4L19 7"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.38, delay: 0.16, ease: 'easeOut' }}
                  />
                </svg>
              </motion.div>
              <h4>Meal plan sent!</h4>
              <p className="muted">
                Delivered to <strong>{emailTarget?.client.fullName}</strong> (
                <code>{emailStatus.to}</code>)
              </p>
              {emailStatus.filename && (
                <div className="email-attachment-pill" style={{ alignSelf: 'center', marginTop: 4 }}>
                  <span>Attached: {emailStatus.filename}</span>
                </div>
              )}
            </motion.div>
            <div className="row modal-actions email-plan-footer">
              <Button variant="secondary" onClick={() => setEmailStatus(null)}>
                Send again
              </Button>
              <Button onClick={closeEmailModal}>Done</Button>
            </div>
          </>
        ) : (
          <>
            <div className="email-plan-body">
              <Field label="Subject">
                <Input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  disabled={sendingEmail}
                />
              </Field>

              <Field label="Message">
                <textarea
                  className="input email-plan-textarea"
                  rows={9}
                  value={emailMessage}
                  onChange={(e) => setEmailMessage(e.target.value)}
                  disabled={sendingEmail}
                />
              </Field>

              <div className="email-signature-preview">
                <div className="muted small" style={{ marginBottom: 4, fontWeight: 600 }}>
                  Signature (appended automatically)
                </div>
                <strong>Zainab Ismaila Hamasani</strong>
                <div className="muted">Registered Dietitian &amp; Clinical Nutritionist</div>
                <div>Diet &amp; NutriPlus · Yola, Nigeria</div>
                <div className="muted">
                  Email: info.dietandnutriplus@gmail.com | WhatsApp/Tel: +234 808 999 8106
                </div>
                <div className="muted">Website: www.dietandnutriplus.com</div>
              </div>

              <div className="email-attachment-pill">
                <span>PDF attached automatically on send</span>
              </div>
            </div>

            {emailStatus?.type === 'err' && (
              <div
                className="alert alert-danger"
                role="alert"
                style={{ margin: '12px 0 0', flexShrink: 0 }}
              >
                {emailStatus.text}
              </div>
            )}

            <div className="row modal-actions email-plan-footer">
              <Button variant="secondary" onClick={closeEmailModal} disabled={sendingEmail}>
                Cancel
              </Button>
              <Button onClick={() => void handleSendEmail()} disabled={sendingEmail}>
                {sendingEmail ? 'Sending…' : 'Send Email'}
              </Button>
            </div>
          </>
        )}
      </Modal>
    </div>
  )
}
