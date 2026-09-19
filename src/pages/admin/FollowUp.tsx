import { useEffect, useState } from 'react'
import { getMockClients, type ClientRecord } from '../../lib/store'
import { api } from '../../lib/api'

interface FollowUpClient {
  clientId: string
  fullName: string
  email: string
  planTier: string
  planDate: Date
  nextFollowUp: Date
  daysUntilFollowUp: number
  status: 'upcoming' | 'due' | 'overdue'
}

function followUpDaysForTier(tier: string): number {
  if (tier === 'plus' || tier === 'clinical') return 28
  return 14
}

function getStatus(days: number): 'upcoming' | 'due' | 'overdue' {
  if (days < 0) return 'overdue'
  if (days <= 3) return 'due'
  return 'upcoming'
}

function formatDate(d: Date): string {
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function daysLabel(days: number): string {
  if (days < 0) return `${Math.abs(days)} days overdue`
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return `In ${days} days`
}

// Sandbox fallback: derive a realistic plan date per client so the
// dashboard shows a mix of upcoming / due / overdue states.
function buildMockFollowUps(records: ClientRecord[]): FollowUpClient[] {
  return records
    .filter((r) => r.plan || r.assessment)
    .map((r, index) => {
      const daysAgo = [40, 12, 2, 30][index % 4]
      const planDate = new Date(Date.now() - daysAgo * 86400000)
      const tier = r.client?.planTier ?? (r.transaction?.status === 'success' ? 'plus' : 'essential')
      const nextFollowUp = new Date(planDate)
      nextFollowUp.setDate(nextFollowUp.getDate() + followUpDaysForTier(tier))
      const diff = Math.ceil((nextFollowUp.getTime() - Date.now()) / 86400000)
      return {
        clientId: r.client.clientId,
        fullName: r.client.fullName,
        email: r.client.email,
        planTier: tier,
        planDate,
        nextFollowUp,
        daysUntilFollowUp: diff,
        status: getStatus(diff),
      }
    })
    .sort((a, b) => a.daysUntilFollowUp - b.daysUntilFollowUp)
}

export function FollowUp() {
  const [clients, setClients] = useState<FollowUpClient[]>([])
  const [loading, setLoading] = useState(true)
  const [sandbox, setSandbox] = useState(false)
  const [filter, setFilter] = useState<'all' | 'overdue' | 'due' | 'upcoming'>('all')
  const [sendingId, setSendingId] = useState<string | null>(null)
  const [sentId, setSentId] = useState<string | null>(null)
  const [errorId, setErrorId] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const res = await api<{ followUps: FollowUpClient[] }>('/admin/follow-ups')
        if (!active) return
        const followUps = res.followUps.map((f) => ({
          ...f,
          planDate: new Date(f.planDate),
          nextFollowUp: new Date(f.nextFollowUp),
        }))
        setClients(followUps)
        setSandbox(false)
      } catch {
        if (!active) return
        const mock = getMockClients()
        setClients(buildMockFollowUps(mock))
        setSandbox(true)
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => { active = false }
  }, [])

  async function sendReminder(client: FollowUpClient) {
    setSendingId(client.clientId)
    setErrorId(null)
    setSentId(null)
    try {
      await api('/admin/send-reminder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: client.clientId,
          email: client.email,
          fullName: client.fullName,
        }),
      })
      setSentId(client.clientId)
      setTimeout(() => setSentId(null), 3000)
    } catch {
      setErrorId(client.clientId)
      setTimeout(() => setErrorId(null), 3000)
    } finally {
      setSendingId(null)
    }
  }

  const filtered = filter === 'all' ? clients : clients.filter((c) => c.status === filter)

  const counts = {
    all: clients.length,
    overdue: clients.filter((c) => c.status === 'overdue').length,
    due: clients.filter((c) => c.status === 'due').length,
    upcoming: clients.filter((c) => c.status === 'upcoming').length,
  }

  if (loading) {
    return (
      <div className="page-loader">
        <span className="page-loader-spin" />
      </div>
    )
  }

  return (
    <div>
      <div className="section-title row-between">
        <div>
          <h2>Follow-up Dashboard</h2>
          <p className="muted">Track client follow-ups and send reminders.</p>
        </div>
      </div>

      {sandbox && (
        <div className="alert alert-info" style={{ marginBottom: 20 }}>
          Live database not connected — showing sample data.
        </div>
      )}

      <div className="followup-stats">
        <div className="followup-stat">
          <span className="followup-stat-num">{counts.all}</span>
          <span className="followup-stat-label">Active Clients</span>
        </div>
        <div className="followup-stat followup-stat-overdue">
          <span className="followup-stat-num">{counts.overdue}</span>
          <span className="followup-stat-label">Overdue</span>
        </div>
        <div className="followup-stat followup-stat-due">
          <span className="followup-stat-num">{counts.due}</span>
          <span className="followup-stat-label">Due Soon</span>
        </div>
        <div className="followup-stat followup-stat-upcoming">
          <span className="followup-stat-num">{counts.upcoming}</span>
          <span className="followup-stat-label">Upcoming</span>
        </div>
      </div>

      <div className="followup-filters">
        {(['all', 'overdue', 'due', 'upcoming'] as const).map((f) => (
          <button
            key={f}
            type="button"
            className={`btn ${filter === f ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilter(f)}
          >
            {f === 'all' ? 'All' : f === 'overdue' ? 'Overdue' : f === 'due' ? 'Due Soon' : 'Upcoming'}
            <span className="filter-count">{counts[f]}</span>
          </button>
        ))}
      </div>

      <div className="followup-list">
        {filtered.length === 0 && (
          <div className="followup-empty">
            <p>No clients match this filter.</p>
          </div>
        )}
        {filtered.map((client) => {
          const isSending = sendingId === client.clientId
          const wasSent = sentId === client.clientId
          const hasError = errorId === client.clientId
          return (
            <div key={client.clientId} className={`followup-row followup-row-${client.status}`}>
              <div className="followup-avatar">
                {(client.fullName || '?').charAt(0)}
              </div>
              <div className="followup-info">
                <span className="followup-name">{client.fullName}</span>
                <span className="followup-email">{client.email}</span>
              </div>
              <div className="followup-tier">
                <span className="tier-badge">{client.planTier}</span>
              </div>
              <div className="followup-date">
                <span className="followup-date-label">Next follow-up</span>
                <span className="followup-date-value">{formatDate(client.nextFollowUp)}</span>
              </div>
              <div className={`followup-status followup-status-${client.status}`}>
                {daysLabel(client.daysUntilFollowUp)}
              </div>
              <button
                type="button"
                className={`btn btn-sm ${wasSent ? 'btn-primary' : hasError ? '' : 'btn-secondary'}`}
                style={hasError ? { borderColor: 'var(--color-danger)', color: 'var(--color-danger)' } : undefined}
                disabled={isSending || sandbox}
                onClick={() => sendReminder(client)}
              >
                {isSending ? 'Sending…' : wasSent ? 'Sent!' : hasError ? 'Failed' : 'Send Reminder'}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
