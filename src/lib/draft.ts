import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'

const PREFIX = 'dietplus.draft.'
const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000

interface DraftEnvelope<T> {
  savedAt: number
  data: T
}

export function saveDraft(key: string, data: unknown): void {
  try {
    const envelope: DraftEnvelope<unknown> = { savedAt: Date.now(), data }
    sessionStorage.setItem(PREFIX + key, JSON.stringify(envelope))
  } catch {
    // Quota exceeded or storage unavailable — draft persistence is best-effort.
  }
}

export function loadDraft<T>(key: string, maxAgeMs: number = DEFAULT_TTL_MS): T | null {
  try {
    const raw = sessionStorage.getItem(PREFIX + key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as DraftEnvelope<T>
    if (!parsed || typeof parsed.savedAt !== 'number') return null
    if (Date.now() - parsed.savedAt > maxAgeMs) {
      sessionStorage.removeItem(PREFIX + key)
      return null
    }
    return parsed.data
  } catch {
    return null
  }
}

export function clearDraft(key: string): void {
  try {
    sessionStorage.removeItem(PREFIX + key)
  } catch {
    // Ignore.
  }
}

/**
 * Drop keys whose value is `undefined` or `NaN` so a JSON round-trip
 * (which turns both into `null`/omits them) does not corrupt state on restore.
 */
export function sanitizeDraft(data: object): object {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(data)) {
    if (v === undefined) continue
    if (typeof v === 'number' && Number.isNaN(v)) continue
    out[k] = v
  }
  return out
}

/**
 * `useState` backed by sessionStorage — state survives a refresh but dies
 * with the tab. Replaces the initial value if a valid draft exists. Only
 * writes when the value actually changes, so mount (and StrictMode's
 * double-mount) never creates a draft for untouched state.
 */
export function useDraft<T>(key: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => loadDraft<T>(key) ?? initial)
  const lastSaved = useRef(value)
  useEffect(() => {
    if (Object.is(value, lastSaved.current)) return
    lastSaved.current = value
    saveDraft(key, value)
  }, [key, value])
  return [value, setValue]
}
