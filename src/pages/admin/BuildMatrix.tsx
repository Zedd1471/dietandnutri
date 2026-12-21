import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  DAY_KEYS,
  DAY_LABELS,
  MEAL_LABELS,
  MEAL_LIBRARY,
  SNACK_LIBRARY,
  FRUIT_LIBRARY,
  TEA_LIBRARY,
  MEAL_TYPES,
  OTHER_MEAL,
  STATIC_CLINICAL_DIRECTIVES,
  createEmptySchedule,
} from '../../lib/constants'
import { getMockClients, type ClientRecord } from '../../lib/store'
import { api } from '../../lib/api'
import { clearDraft, loadDraft, saveDraft } from '../../lib/draft'
import type { DayKey, MealType, Schedule, PlanFeatures, CalorieInfo } from '../../lib/types'
import { Button, Card, Input } from '../../components/ui'
import { Modal } from '../../components/Modal'

interface MatrixDraft {
  schedule: Schedule
  features: PlanFeatures
  enabledDirectives: string[]
  customDirectives: string[]
}

const DEFAULT_FEATURES: PlanFeatures = {
  groceryList: false,
  groceryListContent: '',
  recipes: false,
  recipesContent: '',
  mealPrep: false,
  mealPrepContent: '',
  exercise: false,
  exerciseContent: '',
  guidelines: false,
  guidelinesContent: '',
  portionGuide: false,
  portionGuideContent: '',
  lifestyleCoaching: false,
  lifestyleCoachingContent: '',
}

const FEATURE_META: { key: keyof PlanFeatures; label: string; toggleKey: string; contentKey: string }[] = [
  { key: 'guidelines', label: 'Dietary Guidelines', toggleKey: 'guidelines', contentKey: 'guidelinesContent' },
  { key: 'portionGuide', label: 'Portion Size Guide', toggleKey: 'portionGuide', contentKey: 'portionGuideContent' },
  { key: 'groceryList', label: 'Grocery Shopping List', toggleKey: 'groceryList', contentKey: 'groceryListContent' },
  { key: 'recipes', label: 'Healthy Recipe Ideas', toggleKey: 'recipes', contentKey: 'recipesContent' },
  { key: 'mealPrep', label: 'Meal Prep Tips', toggleKey: 'mealPrep', contentKey: 'mealPrepContent' },
  { key: 'exercise', label: 'Exercise Recommendations', toggleKey: 'exercise', contentKey: 'exerciseContent' },
  { key: 'lifestyleCoaching', label: 'Lifestyle & Habit Coaching', toggleKey: 'lifestyleCoaching', contentKey: 'lifestyleCoachingContent' },
]

function base64ToBlob(base64: string, type = 'application/pdf'): Blob {
  const bin = atob(base64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new Blob([bytes], { type })
}

function normalizeSchedule(raw?: Partial<Schedule> | null): Schedule {
  const base = createEmptySchedule()
  if (!raw) return base
  for (const day of DAY_KEYS) {
    const src = raw[day]
    if (!src) continue
    for (const meal of MEAL_TYPES) {
      if (typeof src[meal] === 'string') {
        base[day][meal] = src[meal]
      }
    }
  }
  return base
}

function calculateCalories(
  gender: string,
  age: number,
  heightCm: number,
  weightKg: number,
): CalorieInfo {
  let bmr: number
  if (gender === 'male') {
    bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + 5
  } else {
    bmr = 10 * weightKg + 6.25 * heightCm - 5 * age - 161
  }
  const tdee = Math.round(bmr * 1.55)
  let recommendation: string
  if (tdee < 1800) recommendation = 'Weight maintenance: ~' + tdee + ' kcal/day'
  else if (tdee < 2200) recommendation = 'Moderate deficit: ~' + (tdee - 300) + ' kcal/day'
  else recommendation = 'Standard plan: ~' + tdee + ' kcal/day'
  return { bmr: Math.round(bmr), tdee, recommendation }
}

export function BuildMatrix() {
  const { id } = useParams<{ id: string }>()
  const [record, setRecord] = useState<ClientRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [sandbox, setSandbox] = useState(false)
  const [schedule, setSchedule] = useState<Schedule>(createEmptySchedule)
  const [features, setFeatures] = useState<PlanFeatures>(DEFAULT_FEATURES)
  const [enabledDirectives, setEnabledDirectives] = useState<string[]>([...STATIC_CLINICAL_DIRECTIVES])
  const [customDirectives, setCustomDirectives] = useState<string[]>([])
  const [newDirective, setNewDirective] = useState('')
  const [calories, setCalories] = useState<CalorieInfo>({ bmr: 0, tdee: 0, recommendation: '' })
  const [generating, setGenerating] = useState(false)
  const [previewing, setPreviewing] = useState(false)
  const [previewUrl, setPreviewUrl] = useState('')
  const [previewOpen, setPreviewOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [downloadUrl, setDownloadUrl] = useState('')

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  useEffect(() => {
    let active = true
    const draft = id ? loadDraft<MatrixDraft>(`build-matrix.${id}`) : null
    ;(async () => {
      try {
        const res = await api<{ client: ClientRecord['client']; assessment: ClientRecord['assessment']; plan: ClientRecord['plan'] }>(
          `/admin/clients/${id}`,
        )
        if (!active) return
        const record: ClientRecord = { client: res.client, transaction: null, assessment: res.assessment, plan: res.plan }
        setRecord(record)
        setSchedule(normalizeSchedule(draft?.schedule ?? record.plan?.schedule))
        setFeatures((prev) => ({ ...prev, ...(record.plan?.features ?? {}), ...(draft?.features ?? {}) }))
        if (draft) {
          setEnabledDirectives(draft.enabledDirectives)
          setCustomDirectives(draft.customDirectives)
        } else if (record.plan?.directives) {
          setEnabledDirectives(record.plan.directives.enabled ?? [...STATIC_CLINICAL_DIRECTIVES])
          setCustomDirectives(record.plan.directives.custom ?? [])
        }
        if (record.plan?.calories?.bmr) {
          setCalories(record.plan.calories)
        }
        setSandbox(false)
      } catch {
        if (!active) return
        const found = getMockClients().find((r) => r.client.clientId === id) ?? null
        setRecord(found)
        setSchedule(normalizeSchedule(draft?.schedule ?? found?.plan?.schedule))
        if (draft) {
          setFeatures((prev) => ({ ...prev, ...draft.features }))
          setEnabledDirectives(draft.enabledDirectives)
          setCustomDirectives(draft.customDirectives)
        }
        setSandbox(true)
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [id])

  useEffect(() => {
    if (loading || !id) return
    saveDraft(`build-matrix.${id}`, { schedule, features, enabledDirectives, customDirectives })
  }, [loading, id, schedule, features, enabledDirectives, customDirectives])

  const constraints = useMemo(() => {
    const list: string[] = []
    const assessment = record?.assessment
    if (assessment) {
      const conditions = assessment.medicalConditions ?? []
      if (
        conditions.includes('Hypertension') ||
        conditions.includes('Prediabetes')
      ) {
        list.push('Restrict oil to 2-3 tbsp canola/olive oil daily')
        list.push('Limit sodium to < 2000 mg/day')
      }
      if (conditions.includes('High Cholesterol')) {
        list.push('Prioritise unsaturated fats; limit egg yolks to 3/week')
      }
      if (conditions.includes('PCOS')) {
        list.push('Keep glycaemic load low; pair carbs with protein')
      }
      if (conditions.includes('Gout')) {
        list.push('Avoid organ meats and limit purine-rich seafood')
      }
      if (assessment.calculated_bmi >= 30) {
        list.push('Portion cap: proteins at palm-size, carbs at fist-size')
      }
    }
    return list
  }, [record])

  useEffect(() => {
    if (!record?.assessment) return
    const a = record.assessment
    if (a.height_cm && a.weight_kg && a.calculated_age) {
      const calc = calculateCalories(
        a.gender ?? 'other',
        a.calculated_age,
        a.height_cm,
        a.weight_kg,
      )
      setCalories(calc)
    }
  }, [record])

  function setMeal(day: DayKey, meal: MealType, value: string) {
    setSaved(false)
    const v = value === OTHER_MEAL ? '' : value
    setSchedule((prev) => ({ ...prev, [day]: { ...prev[day], [meal]: v } }))
  }

  function toggleFeature(key: keyof PlanFeatures) {
    setSaved(false)
    setFeatures((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  function setFeatureContent(key: string, value: string) {
    setSaved(false)
    setFeatures((prev) => ({ ...prev, [key]: value }))
  }

  function toggleDirective(directive: string) {
    setSaved(false)
    setEnabledDirectives((prev) =>
      prev.includes(directive) ? prev.filter((d) => d !== directive) : [...prev, directive],
    )
  }

  function addCustomDirective() {
    const value = newDirective.trim()
    if (!value || customDirectives.includes(value)) return
    setSaved(false)
    setCustomDirectives((prev) => [...prev, value])
    setNewDirective('')
  }

  function removeCustomDirective(directive: string) {
    setSaved(false)
    setCustomDirectives((prev) => prev.filter((d) => d !== directive))
  }

  async function handleSave() {
    if (!record) return
    setSaving(true)
    try {
      await api(`/admin/clients/${record.client.clientId}/plan`, {
        method: 'PUT',
        body: JSON.stringify({
          schedule,
          features,
          calories,
          directives: { enabled: enabledDirectives, custom: customDirectives },
        }),
      })
      setSaved(true)
      if (id) clearDraft(`build-matrix.${id}`)
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Could not save the plan.')
    } finally {
      setSaving(false)
    }
  }

  async function handlePreview() {
    if (!record) return
    setPreviewing(true)
    try {
      const res = await api<{ pdf?: string }>('/preview-pdf', {
        method: 'POST',
        body: JSON.stringify({
          clientId: record.client.clientId,
          schedule,
          constraints,
          features,
          calories,
          directives: [...enabledDirectives, ...customDirectives],
        }),
      })
      if (!res.pdf) {
        throw new Error('No preview PDF was returned.')
      }
      const nextUrl = URL.createObjectURL(base64ToBlob(res.pdf))
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return nextUrl
      })
      setPreviewOpen(true)
    } catch (err) {
      window.alert(
        err instanceof Error ? err.message : 'PDF preview failed. Check the API server logs.',
      )
    } finally {
      setPreviewing(false)
    }
  }

  async function handleGenerate() {
    if (!record) return
    const missing: string[] = []
    for (const day of DAY_KEYS) {
      for (const meal of MEAL_TYPES) {
        if (!schedule[day][meal]) missing.push(`${DAY_LABELS[day]} ${MEAL_LABELS[meal]}`)
      }
    }
    if (missing.length > 0) {
      window.alert(`Assign meals to: ${missing.join(', ')}`)
      return
    }

    setGenerating(true)
    try {
      const res = await api<{ pdfUrl?: string; pdf?: string }>('/generate-pdf', {
        method: 'POST',
        body: JSON.stringify({
          clientId: record.client.clientId,
          schedule,
          constraints,
          features,
          calories,
          directives: [...enabledDirectives, ...customDirectives],
        }),
      })
      if (res.pdfUrl) {
        setDownloadUrl(res.pdfUrl)
      } else if (res.pdf) {
        setDownloadUrl(URL.createObjectURL(base64ToBlob(res.pdf)))
      } else {
        throw new Error('No PDF was returned.')
      }
    } catch (err) {
      setDownloadUrl('')
      window.alert(
        err instanceof Error ? err.message : 'PDF generation failed. Check the API server logs.',
      )
    } finally {
      setGenerating(false)
    }
  }

  if (loading) {
    return (
      <div className="page-loader">
        <span className="page-loader-spin" />
      </div>
    )
  }

  if (!record) {
    return (
      <Card>
        <h3>Client not found</h3>
        <p className="muted" style={{ marginTop: 8 }}>
          No registry entry matches this identifier.
        </p>
        <Link to="/admin/clients" className="btn btn-secondary" style={{ marginTop: 16 }}>
          Back to registry
        </Link>
      </Card>
    )
  }

  if (!record.assessment) {
    return (
      <Card>
        <h3>Assessment pending</h3>
        <p className="muted" style={{ marginTop: 8 }}>
          {record.client.fullName} has confirmed payment but has not completed
          the clinical intake. A plan cannot be built until the assessment exists.
        </p>
        <Link to="/admin/clients" className="btn btn-secondary" style={{ marginTop: 16 }}>
          Back to registry
        </Link>
      </Card>
    )
  }

  const assessment = record.assessment
  const assessmentConditions = assessment.medicalConditions ?? []

  return (
    <div>
      <div className="section-title row-between">
        <div>
          <h2>Build · {record.client.fullName}</h2>
            <p className="muted">
              BMI {assessment.calculated_bmi} ·{' '}
              {assessmentConditions.length
                ? assessmentConditions.join(', ')
                : 'no medical constraints'}
            </p>
        </div>
        <Link to="/admin/clients" className="btn btn-secondary">
          Registry
        </Link>
      </div>

      {sandbox && (
        <div className="alert alert-info" style={{ marginBottom: 20 }}>
          Live database not connected — showing sample data. Start the API server with
          MONGODB_URI set to save plans and generate PDFs against real records.
        </div>
      )}

      <div className="grid grid-2 align-start">
        <Card
          title="7-Day Meal Matrix"
          subtitle="Map meals from the library to each slot. Empty slots block final generation, but you can preview anytime."
        >
          <div style={{ overflowX: 'auto' }}>
            <datalist id="meal-library">
              {MEAL_LIBRARY.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
            <datalist id="snack-library">
              {SNACK_LIBRARY.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
            <datalist id="fruit-library">
              {FRUIT_LIBRARY.map((f) => (
                <option key={f} value={f} />
              ))}
            </datalist>
            <datalist id="tea-library">
              {TEA_LIBRARY.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
            <table className="matrix">
              <thead>
                <tr>
                  <th></th>
                  {DAY_KEYS.map((day) => (
                    <th key={day}>{DAY_LABELS[day]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {MEAL_TYPES.map((meal) => (
                  <tr key={meal}>
                    <td className="meal-head">{MEAL_LABELS[meal]}</td>
                    {DAY_KEYS.map((day) => (
                      <td key={day}>
                        <Input
                          list={
                            meal === 'snack' ? 'snack-library'
                            : meal === 'fruit' ? 'fruit-library'
                            : meal === 'tea' ? 'tea-library'
                            : 'meal-library'
                          }
                          value={schedule[day][meal]}
                          onChange={(e) => setMeal(day, meal, e.target.value)}
                          placeholder="Type or pick…"
                          style={{ fontSize: '0.75rem', width: '100%', boxSizing: 'border-box' }}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div>
          {calories.bmr > 0 && (
            <Card title="Calorie Estimate" subtitle="Mifflin-St Jeor equation · activity factor 1.55">
              <div className="stack" style={{ gap: 12 }}>
                <div className="row-between">
                  <span className="muted small">BMR</span>
                  <strong>{calories.bmr} kcal/day</strong>
                </div>
                <div className="row-between">
                  <span className="muted small">TDEE (est.)</span>
                  <strong>{calories.tdee} kcal/day</strong>
                </div>
                <div className="alert alert-info" style={{ marginTop: 0 }}>
                  {calories.recommendation}
                </div>
              </div>
            </Card>
          )}

          <Card
            title="Clinical Constraints"
            subtitle="Injected into the generated document. Derived from the assessment."
          >
            <ul className="plan-list">
              {constraints.map((c) => (
                <li key={c}>{c}</li>
              ))}
              {assessmentConditions.length === 0 && (
                <li>Standard plan — no condition-specific restrictions.</li>
              )}
            </ul>
          </Card>

          <Card
            title="Feature Sections"
            subtitle="Toggle optional sections on/off. Enter content when enabled."
          >
            <div className="feature-toggles">
              {FEATURE_META.map((f) => (
                <div key={f.key} className="feature-toggle-row">
                  <label className="toggle-label">
                    <input
                      type="checkbox"
                      checked={!!features[f.toggleKey as keyof PlanFeatures]}
                      onChange={() => toggleFeature(f.toggleKey as keyof PlanFeatures)}
                    />
                    <span className="toggle-switch" />
                    <span className="toggle-text">{f.label}</span>
                  </label>
                  {!!features[f.toggleKey as keyof PlanFeatures] && (
                    <textarea
                      className="feature-content-input"
                      value={(features[f.contentKey as keyof PlanFeatures] as string) ?? ''}
                      onChange={(e) => setFeatureContent(f.contentKey, e.target.value)}
                      placeholder={`Enter ${f.label.toLowerCase()} content…`}
                      rows={3}
                    />
                  )}
                </div>
              ))}
            </div>
          </Card>

          <Card
            title="Clinical Directives"
            subtitle="Toggle presets on/off, or add your own. Only selected directives go into the PDF."
          >
            <div className="feature-toggles">
              {STATIC_CLINICAL_DIRECTIVES.map((d) => (
                <div key={d} className="feature-toggle-row">
                  <label className="toggle-label">
                    <input
                      type="checkbox"
                      checked={enabledDirectives.includes(d)}
                      onChange={() => toggleDirective(d)}
                    />
                    <span className="toggle-switch" />
                    <span className="toggle-text">{d}</span>
                  </label>
                </div>
              ))}
              {customDirectives.map((d) => (
                <div key={d} className="feature-toggle-row">
                  <span className="badge badge-removable">
                    {d}
                    <button
                      type="button"
                      className="badge-remove"
                      aria-label={`Remove directive: ${d}`}
                      onClick={() => removeCustomDirective(d)}
                    >
                      ×
                    </button>
                  </span>
                </div>
              ))}
            </div>
            <div className="row category-add-row">
              <input
                type="text"
                className="input"
                value={newDirective}
                onChange={(e) => setNewDirective(e.target.value)}
                placeholder="Add a custom directive…"
                onKeyDown={(e) => { if (e.key === 'Enter') addCustomDirective() }}
              />
              <button
                type="button"
                className="btn btn-secondary"
                disabled={!newDirective.trim()}
                onClick={addCustomDirective}
              >
                Add
              </button>
            </div>
          </Card>

          <Card title="Document">
            <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
              <Button onClick={handleSave} disabled={saving} variant="secondary">
                {saving ? 'Saving…' : 'Save plan'}
              </Button>
              <Button onClick={handlePreview} disabled={previewing} variant="secondary">
                {previewing ? 'Rendering…' : 'Preview PDF'}
              </Button>
              <Button onClick={handleGenerate} disabled={generating} className="btn-block">
                {generating ? 'Generating…' : 'Generate Document'}
              </Button>
            </div>
            <p className="small muted" style={{ marginTop: 8 }}>
              Preview works even when the meal matrix is incomplete and does not save or email the client.
            </p>
            {saved && (
              <p className="small muted" style={{ marginTop: 8 }}>
                Plan saved to the registry.
              </p>
            )}
            {downloadUrl && (
              <a href={downloadUrl} target="_blank" rel="noreferrer" style={{ display: 'block', marginTop: 12 }}>
                <Button variant="secondary" className="btn-block">
                  Download PDF
                </Button>
              </a>
            )}
          </Card>
        </div>
      </div>

      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={`Draft Preview · ${record.client.fullName}`}
        subtitle="Preview only — not saved or sent to the client. Empty meal slots show as —."
        className="pdf-preview-modal"
      >
        {previewUrl && (
          <iframe
            src={previewUrl}
            title="Meal Plan PDF Preview"
            className="pdf-preview-frame"
          />
        )}
        <div className="row modal-actions" style={{ marginTop: 14 }}>
          {previewUrl && (
            <a href={previewUrl} target="_blank" rel="noreferrer" className="btn btn-secondary">
              Open in new tab
            </a>
          )}
          <Button onClick={() => setPreviewOpen(false)}>Close</Button>
        </div>
      </Modal>
    </div>
  )
}
