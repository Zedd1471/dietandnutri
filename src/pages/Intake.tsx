import { useEffect, useMemo, useRef, useState } from 'react'
import { useForm, type DefaultValues } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from 'react-router-dom'
import {
  ALLERGY_OPTIONS,
  MEDICAL_CONDITIONS,
  OTHER,
  PROTEIN_OPTIONS,
  SAFETY_LIMITS,
  createPlanId,
  calculateIdealBodyWeight,
} from '../lib/constants'
import {
  assessmentSchema,
  type AssessmentInput,
} from '../lib/schemas/assessment'
import { clearDraft, loadDraft, sanitizeDraft, saveDraft } from '../lib/draft'
import { Button, Card, Field, Input, Textarea } from '../components/ui'
import { Reveal } from '../components/motion'
import type { UseFormRegisterReturn } from 'react-hook-form'

type Step = 'details' | 'medical' | 'dietary' | 'review'

const DRAFT_KEY = 'intake'

interface IntakeDraft {
  values: Record<string, unknown>
  step: Step
}

const INTAKE_DEFAULTS: DefaultValues<AssessmentInput> = {
  fullName: '',
  email: '',
  phone: '',
  height_cm: undefined,
  weight_kg: undefined,
  gender: undefined,
  medicalConditions: [],
  otherCondition: '',
  systolicBp: null,
  diastolicBp: null,
  allergies: [],
  otherAllergy: '',
  aversions: '',
  preferredProteins: [],
  otherProtein: '',
}

const STEPS: { id: Step; label: string }[] = [
  { id: 'details', label: 'Anthropometrics' },
  { id: 'medical', label: 'Medical' },
  { id: 'dietary', label: 'Preferences' },
  { id: 'review', label: 'Review' },
]

function mergeOther(base: string[], other: string | undefined): string[] {
  const list = base.filter((x) => x !== OTHER)
  if (other) list.push(`Other: ${other}`)
  return list
}

function StepIndicator({ current }: { current: Step }) {
  const idx = STEPS.findIndex((s) => s.id === current)
  return (
    <div className="step-indicator">
      {STEPS.map((s, i) => (
        <div
          key={s.id}
          className={`step-dot ${i < idx ? 'done' : ''} ${i === idx ? 'current' : ''}`}
          title={s.label}
        />
      ))}
    </div>
  )
}

function ChipToggle({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className={`chip ${checked ? 'on' : ''}`}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  )
}

function OtherField({
  label,
  placeholder,
  error,
  register,
}: {
  label: string
  placeholder: string
  error?: string
  register: UseFormRegisterReturn
}) {
  return (
    <Field label={label} error={error}>
      <Input placeholder={placeholder} invalid={!!error} {...register} />
    </Field>
  )
}

export function Intake() {
  const navigate = useNavigate()
  const draft = useMemo(() => loadDraft<IntakeDraft>(DRAFT_KEY), [])
  const [step, setStep] = useState<Step>(draft?.step ?? 'details')
  const [showRestored, setShowRestored] = useState(() => draft !== null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const stepRef = useRef(step)
  const lastSavedStep = useRef(step)

  useEffect(() => {
    stepRef.current = step
  }, [step])

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    trigger,
    getValues,
    formState: { errors },
  } = useForm<AssessmentInput>({
    resolver: zodResolver(assessmentSchema),
    mode: 'onChange',
    defaultValues: {
      ...INTAKE_DEFAULTS,
      ...(draft?.values as DefaultValues<AssessmentInput> | undefined),
    },
  })

  useEffect(() => {
    const sub = watch((values) => {
      saveDraft(DRAFT_KEY, {
        values: sanitizeDraft(values),
        step: stepRef.current,
      })
    })
    return () => sub.unsubscribe()
  }, [watch])

  useEffect(() => {
    // Only save when the step actually changes (getValues keeps the payload
    // current); value changes are handled by the watch subscription. The
    // change check also keeps mount (and StrictMode's double-mount) silent,
    // so no empty draft is created on a pristine visit or after "Start over".
    if (step === lastSavedStep.current) return
    lastSavedStep.current = step
    saveDraft(DRAFT_KEY, { values: sanitizeDraft(getValues()), step })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step])

  const height = watch('height_cm')
  const weight = watch('weight_kg')
  const systolicBp = watch('systolicBp')
  const diastolicBp = watch('diastolicBp')
  const dateOfBirth = watch('dateOfBirth')

  const bmi = useMemo(() => {
    if (height && weight && height > 0) {
      const h = height / 100
      return Math.round((weight / (h * h)) * 10) / 10
    }
    return null
  }, [height, weight])

  const age = useMemo(() => {
    if (!dateOfBirth) return null
    const birth = new Date(dateOfBirth)
    const today = new Date()
    let years = today.getFullYear() - birth.getFullYear()
    const monthDiff = today.getMonth() - birth.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      years--
    }
    return years >= 0 && years <= 150 ? years : null
  }, [dateOfBirth])

  const gender = watch('gender')
  const idealBodyWeight = useMemo(
    () => (height && gender ? calculateIdealBodyWeight(gender, height) : null),
    [height, gender],
  )

  const bpThreshold =
    (systolicBp != null && systolicBp >= SAFETY_LIMITS.systolicBp) ||
    (diastolicBp != null && diastolicBp >= SAFETY_LIMITS.diastolicBp)

  const bmiCategory = bmi
    ? bmi < 18.5
      ? 'Underweight'
      : bmi < 25
        ? 'Healthy range'
        : bmi < 30
          ? 'Overweight'
          : 'Obese'
    : null

  function toggleInArray(
    key: 'medicalConditions' | 'allergies' | 'preferredProteins',
    value: string,
  ) {
    setValue(
      key,
      watch(key).includes(value)
        ? watch(key).filter((x) => x !== value)
        : [...watch(key), value],
      { shouldValidate: true },
    )
  }

  async function next() {
    const fields =
      step === 'details'
        ? ['fullName', 'email', 'phone', 'dateOfBirth', 'gender', 'height_cm', 'weight_kg']
        : step === 'medical'
          ? ['medicalConditions', 'otherCondition']
          : ['allergies', 'otherAllergy', 'preferredProteins', 'otherProtein', 'aversions']
    const ok = await trigger(fields as (keyof AssessmentInput)[])
    if (!ok) return
    setShowRestored(false)
    setStep((s) => STEPS[STEPS.findIndex((x) => x.id === s) + 1].id)
  }

  function onValid(data: AssessmentInput) {
    setSubmitError(null)
    if (step !== 'review') {
      void next()
      return
    }
    let checkout: { clientId?: string; reference?: string } = {}
    try {
      checkout = JSON.parse(sessionStorage.getItem('dietplus.checkout') ?? '{}')
    } catch {
      checkout = {}
    }
    const record = {
      assessmentId: createPlanId(),
      clientId: checkout.clientId ?? createPlanId(),
      ...data,
      medicalConditions: mergeOther(data.medicalConditions, data.otherCondition),
      allergies: mergeOther(data.allergies, data.otherAllergy),
      preferredProteins: mergeOther(data.preferredProteins, data.otherProtein),
      calculated_bmi: bmi ?? 0,
      calculated_age: age ?? 0,
      completed: true,
    }
    try {
      sessionStorage.setItem('dietplus.assessment', JSON.stringify(record))
    } catch {
      // storage unavailable — continue
    }
    clearDraft(DRAFT_KEY)
    navigate('/intake/success')
    fetch('/api/assessments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...record, reference: checkout.reference }),
    }).catch(() => {
      // Server unreachable — the local record is enough for the sandbox demo.
    })
  }

  const conditions = mergeOther(watch('medicalConditions'), watch('otherCondition'))
  const allergies = mergeOther(watch('allergies'), watch('otherAllergy'))
  const proteins = mergeOther(watch('preferredProteins'), watch('otherProtein'))

  return (
    <main className="container page" style={{ maxWidth: 760 }}>
      <Reveal>
        <div className="section-title">
          <h2>Tell us about you</h2>
          <p className="muted">Your answers directly shape the meal plan the clinician builds for you.</p>
        </div>
      </Reveal>

      <StepIndicator current={step} />

      {showRestored && (
        <div
          className="alert alert-info draft-restore-notice"
          role="status"
          style={{ marginTop: 16 }}
        >
          <span>We restored your progress from this session.</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              clearDraft(DRAFT_KEY)
              window.location.reload()
            }}
          >
            Start over
          </button>
        </div>
      )}

      <Card>
        <form
          onSubmit={handleSubmit(onValid, (errs) => {
            const msgs = Object.values(errs)
              .map((e) => (e?.message ? String(e.message) : ''))
              .filter(Boolean)
            setSubmitError(
              msgs.length
                ? msgs.join('. ')
                : 'Please review your answers and try again.',
            )
          })}
          noValidate
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            const t = e.target
            if (!(t instanceof HTMLInputElement)) return
            if (
              t.type === 'checkbox' ||
              t.type === 'radio' ||
              t.type === 'button' ||
              t.type === 'submit' ||
              t.type === 'file'
            )
              return
            if (step !== 'review') {
              e.preventDefault()
              void next()
            }
          }}
        >
        {step === 'details' && (
          <div>
            <h3>Step 1 · Anthropometrics</h3>
            <div className="grid grid-2" style={{ marginTop: 16 }}>
              <Field label="Full name" error={errors.fullName?.message}>
                <Input placeholder="e.g. Adaeze Okafor" invalid={!!errors.fullName} {...register('fullName')} />
              </Field>
              <Field label="Email" error={errors.email?.message}>
                <Input type="email" placeholder="you@example.com" invalid={!!errors.email} {...register('email')} />
              </Field>
              <Field label="Phone (optional)" error={errors.phone?.message}>
                <Input type="tel" placeholder="+234 800 000 0000" invalid={!!errors.phone} {...register('phone')} />
              </Field>
              <Field label="Date of birth" error={errors.dateOfBirth?.message}>
                <Input type="date" invalid={!!errors.dateOfBirth} {...register('dateOfBirth')} />
              </Field>
              <Field label="Gender" error={errors.gender?.message}>
                <select
                  className={`select ${errors.gender ? 'input-invalid' : ''}`}
                  {...register('gender')}
                >
                  <option value="">Select…</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </Field>
              <Field
                label="Height (cm)"
                error={errors.height_cm?.message}
                hint="90–250 cm"
              >
                <Input
                  type="number"
                  inputMode="decimal"
                  placeholder="165"
                  invalid={!!errors.height_cm}
                  {...register('height_cm', { valueAsNumber: true })}
                />
              </Field>
              <Field
                label="Weight (kg)"
                error={errors.weight_kg?.message}
                hint="30–300 kg"
              >
                <Input
                  type="number"
                  inputMode="decimal"
                  placeholder="82"
                  invalid={!!errors.weight_kg}
                  {...register('weight_kg', { valueAsNumber: true })}
                />
              </Field>
            </div>

            {bmi !== null && (
              <div className="alert alert-info" style={{ marginTop: 8 }}>
                <div>
                  <strong>BMI: {bmi}</strong> — {bmiCategory}.{' '}
                  <span className="muted">Calculated client-side.</span>
                </div>
              </div>
            )}

            {idealBodyWeight !== null && (
              <div className="alert alert-info" style={{ marginTop: 8 }}>
                <div>
                  <strong>Ideal Body Weight: {idealBodyWeight} kg</strong>{' '}
                  <span className="muted">({gender === 'male' ? 'Hamwi (male)' : 'Hamwi (female)'} formula).</span>
                </div>
              </div>
            )}
          </div>
        )}

        {step === 'medical' && (
          <div>
            <h3>Step 2 · Medical Constraints</h3>
            <p className="muted small" style={{ marginTop: 8 }}>
              Select any that apply. These inject clinical restrictions into your plan.
            </p>
            <div className="chip-set" style={{ marginTop: 16 }}>
              {MEDICAL_CONDITIONS.map((condition) => (
                <ChipToggle
                  key={condition}
                  label={condition}
                  checked={watch('medicalConditions').includes(condition)}
                  onChange={() => toggleInArray('medicalConditions', condition)}
                />
              ))}
              <ChipToggle
                label={OTHER}
                checked={watch('medicalConditions').includes(OTHER)}
                onChange={() => toggleInArray('medicalConditions', OTHER)}
              />
            </div>

            {watch('medicalConditions').includes(OTHER) && (
              <div style={{ marginTop: 12 }}>
                <OtherField
                  label="Specify condition"
                  placeholder="e.g. Fatty liver, CKD stage 3…"
                  error={errors.otherCondition?.message}
                  register={register('otherCondition')}
                />
              </div>
            )}

            <div className="grid grid-2" style={{ marginTop: 20 }}>
              <Field
                label="Systolic BP (optional)"
                hint="mmHg, seated reading"
                error={errors.systolicBp?.message}
              >
                <Input
                  type="number"
                  placeholder="120"
                  invalid={!!errors.systolicBp}
                  {...register('systolicBp', {
                    setValueAs: (v: unknown) => {
                      if (v === '' || v === null || v === undefined) return null
                      const n = Number(v)
                      return Number.isNaN(n) ? null : n
                    },
                  })}
                />
              </Field>
              <Field
                label="Diastolic BP (optional)"
                hint="mmHg, seated reading"
                error={errors.diastolicBp?.message}
              >
                <Input
                  type="number"
                  placeholder="80"
                  invalid={!!errors.diastolicBp}
                  {...register('diastolicBp', {
                    setValueAs: (v: unknown) => {
                      if (v === '' || v === null || v === undefined) return null
                      const n = Number(v)
                      return Number.isNaN(n) ? null : n
                    },
                  })}
                />
              </Field>
            </div>

            {bpThreshold && (
              <div className="alert alert-warning" style={{ marginTop: 8 }}>
                Safety threshold flagged: BP ≥ {SAFETY_LIMITS.systolicBp}/
                {SAFETY_LIMITS.diastolicBp} mmHg. The clinician must limit
                exercise-related directives and prioritize sodium control.
              </div>
            )}
          </div>
        )}

        {step === 'dietary' && (
          <div>
            <h3>Step 3 · Dietary Preferences</h3>

            <div style={{ marginTop: 16 }}>
              <span className="label">Allergies</span>
              <div className="chip-set" style={{ marginTop: 10 }}>
                {ALLERGY_OPTIONS.map((allergy) => (
                  <ChipToggle
                    key={allergy}
                    label={allergy}
                    checked={watch('allergies').includes(allergy)}
                    onChange={() => toggleInArray('allergies', allergy)}
                  />
                ))}
                <ChipToggle
                  label={OTHER}
                  checked={watch('allergies').includes(OTHER)}
                  onChange={() => toggleInArray('allergies', OTHER)}
                />
              </div>
              {watch('allergies').includes(OTHER) && (
                <div style={{ marginTop: 12 }}>
                  <OtherField
                    label="Specify allergy"
                    placeholder="e.g. Sesame, mustard…"
                    error={errors.otherAllergy?.message}
                    register={register('otherAllergy')}
                  />
                </div>
              )}
            </div>

            <div style={{ marginTop: 20 }}>
              <span className="label">Preferred proteins</span>
              <div className="chip-set" style={{ marginTop: 10 }}>
                {PROTEIN_OPTIONS.map((protein) => (
                  <ChipToggle
                    key={protein}
                    label={protein}
                    checked={watch('preferredProteins').includes(protein)}
                    onChange={() => toggleInArray('preferredProteins', protein)}
                  />
                ))}
                <ChipToggle
                  label={OTHER}
                  checked={watch('preferredProteins').includes(OTHER)}
                  onChange={() => toggleInArray('preferredProteins', OTHER)}
                />
              </div>
              {watch('preferredProteins').includes(OTHER) && (
                <div style={{ marginTop: 12 }}>
                  <OtherField
                    label="Specify protein"
                    placeholder="e.g. Turkey, goat meat…"
                    error={errors.otherProtein?.message}
                    register={register('otherProtein')}
                  />
                </div>
              )}
            </div>

            <div style={{ marginTop: 20 }}>
              <Field
                label="Aversions"
                hint="Foods you dislike or refuse. The clinician will avoid these."
                error={errors.aversions?.message}
              >
                <Textarea
                  placeholder="e.g. I don't eat offal, no palm oil…"
                  invalid={!!errors.aversions}
                  {...register('aversions')}
                />
              </Field>
            </div>
          </div>
        )}

        {step === 'review' && (
          <div>
            <h3>Review &amp; Submit</h3>
            <div className="stack" style={{ marginTop: 16 }}>
              <div className="row-between">
                <span className="muted small">Name</span>
                <strong>{watch('fullName')}</strong>
              </div>
              <div className="row-between">
                <span className="muted small">Date of birth / Age</span>
                <strong>
                  {watch('dateOfBirth')} {age !== null ? `(${age} years)` : ''}
                </strong>
              </div>
              <div className="row-between">
                <span className="muted small">Gender</span>
                <strong>{watch('gender') || '—'}</strong>
              </div>
              <div className="row-between">
                <span className="muted small">Height / Weight</span>
                <strong>
                  {watch('height_cm')} cm · {watch('weight_kg')} kg
                </strong>
              </div>
              <div className="row-between">
                <span className="muted small">BMI</span>
                <strong>{bmi ?? '—'}</strong>
              </div>
              <div className="row-between">
                <span className="muted small">Medical conditions</span>
                <strong>{conditions.length ? conditions.join(', ') : 'None'}</strong>
              </div>
              <div className="row-between">
                <span className="muted small">Allergies</span>
                <strong>{allergies.length ? allergies.join(', ') : 'None'}</strong>
              </div>
              <div className="row-between">
                <span className="muted small">Preferred proteins</span>
                <strong>{proteins.join(', ') || '—'}</strong>
              </div>
            </div>
          </div>
        )}

        {submitError && (
          <div className="alert alert-danger" style={{ marginTop: 16 }}>
            <strong>Submission blocked:</strong> {submitError}
          </div>
        )}

        <div className="row" style={{ marginTop: 24, justifyContent: 'space-between' }}>
          <Button
            variant="secondary"
            type="button"
            onClick={() => {
              setSubmitError(null)
              setStep((s) => STEPS[STEPS.findIndex((x) => x.id === s) - 1].id)
            }}
            disabled={step === 'details'}
          >
            Back
          </Button>
          {step === 'review' ? (
            <Button key="submit" type="submit">Submit Assessment</Button>
          ) : (
            <Button key="continue" type="button" onClick={next}>Continue</Button>
          )}
        </div>
        </form>
      </Card>
    </main>
  )
}
