import type { ClientRecord } from './store'

export interface FollowUpClient {
  clientId: string
  fullName: string
  email: string
  planTier: string
  planDate: Date
  nextFollowUp: Date
  daysUntilFollowUp: number
  status: 'upcoming' | 'due' | 'overdue'
}

export function followUpDaysForTier(tier: string): number {
  if (tier === 'plus' || tier === 'clinical') return 28
  return 14
}

export function getFollowUpStatus(days: number): 'upcoming' | 'due' | 'overdue' {
  if (days < 0) return 'overdue'
  if (days <= 3) return 'due'
  return 'upcoming'
}

export function formatFollowUpDate(d: Date | string | number): string {
  const date = d instanceof Date ? d : new Date(d)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function followUpDaysLabel(days: number): string {
  if (days < 0) return `${Math.abs(days)} days overdue`
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return `In ${days} days`
}

// Sandbox fallback: derive a realistic plan date per client so the
// dashboard shows a mix of upcoming / due / overdue states.
export function buildMockFollowUps(records: ClientRecord[]): FollowUpClient[] {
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
        status: getFollowUpStatus(diff),
      }
    })
    .sort((a, b) => a.daysUntilFollowUp - b.daysUntilFollowUp)
}
