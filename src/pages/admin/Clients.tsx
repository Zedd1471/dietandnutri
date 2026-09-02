import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMockClients, type ClientRecord } from '../../lib/store'
import { api } from '../../lib/api'
import { Badge, Button, Card } from '../../components/ui'

export function Clients() {
  const [records, setRecords] = useState<ClientRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [sandbox, setSandbox] = useState(false)

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const res = await api<{ records: ClientRecord[] }>('/admin/clients')
        if (!active) return
        setRecords(res.records)
        setSandbox(false)
      } catch {
        if (!active) return
        setRecords(getMockClients())
        setSandbox(true)
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const success = records.filter((r) => r.transaction?.status === 'success')
  const built = records.filter((r) => r.plan)

  return (
    <div>
      <div className="section-title row-between">
        <div>
          <h2>Client Registry</h2>
          <p className="muted">Sorted by payment confirmation and pending assessments.</p>
        </div>
      </div>

      {sandbox && (
        <div className="alert alert-info" style={{ marginBottom: 20 }}>
          Live database not connected — showing the sample registry. Start the API server
          (npm run dev:server) with MONGODB_URI set to see real records.
        </div>
      )}

      <div className="grid grid-3" style={{ marginBottom: 24 }}>
        <Card>
          <div className="muted small">Active clients</div>
          <div className="stat">{loading ? '…' : records.length}</div>
        </Card>
        <Card>
          <div className="muted small">Payments confirmed</div>
          <div className="stat">{loading ? '…' : success.length}</div>
        </Card>
        <Card>
          <div className="muted small">Plans built</div>
          <div className="stat">{loading ? '…' : built.length}</div>
        </Card>
      </div>

      <Card>
        <table className="table">
          <thead>
            <tr>
              <th>Client</th>
              <th>Contact</th>
              <th>Payment</th>
              <th>Amount</th>
              <th>Assessment</th>
              <th>Plan</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {records.map((r) => (
              <tr key={r.client.clientId}>
                <td>
                  <strong>{r.client.fullName}</strong>
                  <div className="muted small">{r.client.clientId}</div>
                </td>
                <td>
                  <div>{r.client.email}</div>
                  <div className="muted small">{r.client.phone || '—'}</div>
                </td>
                <td>
                  {r.transaction ? (
                    <>
                      <Badge tone={r.transaction.status}>{r.transaction.status}</Badge>
                      <div className="muted small">{r.transaction.transactionId}</div>
                    </>
                  ) : (
                    <Badge tone="pending">pending</Badge>
                  )}
                </td>
                <td>{r.transaction ? `₦${r.transaction.amount.toLocaleString()}` : '—'}</td>
                <td>
                  {r.assessment?.completed ? (
                    <Badge tone="success">completed</Badge>
                  ) : (
                    <Badge tone="pending">incomplete</Badge>
                  )}
                </td>
                <td>
                  {r.plan ? (
                    <Badge tone="success">built</Badge>
                  ) : (
                    <Badge tone="pending">not built</Badge>
                  )}
                </td>
                <td>
                  <Link to={`/admin/build/${r.client.clientId}`}>
                    <Button variant="secondary">Build plan</Button>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}
