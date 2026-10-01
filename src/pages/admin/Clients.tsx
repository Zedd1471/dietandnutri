import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getMockClients, normalizeClientRecords, type ClientRecord } from '../../lib/store'
import { api, ApiError } from '../../lib/api'
import { Badge, Card, Input } from '../../components/ui'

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
                <div className="row" style={{ gap: 8, flexShrink: 0 }}>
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
    </div>
  )
}
