import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { OfflineBanner } from '../components/OfflineBanner'
import { Button } from '../components/UI/Button'
import { Card } from '../components/UI/Card'
import { Field, selectClassName } from '../components/UI/Field'
import { ApiError, createSession, startSession } from '../services/api'
import { levelTag } from '../lib/format'
import {
  DIFFICULTIES,
  DURATIONS,
  EXPERIENCE_LEVELS,
  INTERVIEW_TYPES,
  JOB_ROLES,
  MODES,
  type Difficulty,
  type Duration,
  type ExperienceLevel,
  type InterviewType,
  type JobRole,
  type Mode,
} from '../types/api'

const ROLE_LABELS: Record<JobRole, string> = {
  python: 'Python Developer',
  frontend: 'Frontend Developer',
  backend: 'Backend Developer',
  fullstack: 'Full Stack Developer',
  data_analyst: 'Data Analyst',
  data_scientist: 'Data Scientist',
  ml_engineer: 'Machine Learning Engineer',
}

const EXPERIENCE_LABELS: Record<ExperienceLevel, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
}

const TYPE_LABELS: Record<InterviewType, string> = {
  technical: 'Technical interview',
  hr: 'HR interview',
  behavioural: 'Behavioural interview',
  coding: 'Coding interview',
  mixed: 'Mixed interview',
}

const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  adaptive: 'Adaptive',
}

function isJobRole(value: string): value is JobRole {
  return (JOB_ROLES as readonly string[]).includes(value)
}

function isExperienceLevel(value: string): value is ExperienceLevel {
  return (EXPERIENCE_LEVELS as readonly string[]).includes(value)
}

function isInterviewType(value: string): value is InterviewType {
  return (INTERVIEW_TYPES as readonly string[]).includes(value)
}

function isDifficulty(value: string): value is Difficulty {
  return (DIFFICULTIES as readonly string[]).includes(value)
}

function isDuration(value: number): value is Duration {
  return (DURATIONS as readonly number[]).includes(value)
}

function isMode(value: string): value is Mode {
  return (MODES as readonly string[]).includes(value)
}

const ghostLink =
  'inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border border-line bg-surface px-4 text-sm font-semibold text-paper transition-colors duration-150 hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas'

interface SetupForm {
  jobRole: JobRole | ''
  experienceLevel: ExperienceLevel
  interviewType: InterviewType
  difficulty: Difficulty
  duration: Duration
  mode: Mode
}

export function InterviewSetup() {
  const navigate = useNavigate()
  const [form, setForm] = useState<SetupForm>({
    jobRole: '',
    experienceLevel: 'beginner',
    interviewType: 'technical',
    difficulty: 'easy',
    duration: 10,
    mode: 'text',
  })
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [authRequired, setAuthRequired] = useState(false)

  const valid =
    isJobRole(form.jobRole) &&
    isExperienceLevel(form.experienceLevel) &&
    isInterviewType(form.interviewType) &&
    isDifficulty(form.difficulty) &&
    isDuration(form.duration) &&
    isMode(form.mode)

  const summary = [
    isJobRole(form.jobRole) ? ROLE_LABELS[form.jobRole] : 'Job role not chosen',
    `${EXPERIENCE_LABELS[form.experienceLevel]} (${levelTag(form.experienceLevel)})`,
    TYPE_LABELS[form.interviewType],
    DIFFICULTY_LABELS[form.difficulty],
    `${form.duration} min`,
  ].join(' · ')

  async function handleStart() {
    if (!valid || pending || !isJobRole(form.jobRole)) return
    setPending(true)
    setError(null)
    setAuthRequired(false)
    try {
      const session = await createSession({
        job_role: form.jobRole,
        experience_level: form.experienceLevel,
        interview_type: form.interviewType,
        difficulty: form.difficulty,
        duration: form.duration,
        mode: form.mode,
      })
      await startSession(session.session_id)
      navigate(`/interview/${session.session_id}`)
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        setAuthRequired(true)
      } else {
        setError(
          caught instanceof ApiError
            ? caught.detail
            : 'Could not start the interview. Is the backend running?',
        )
      }
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="mx-auto w-full max-w-[720px] px-6 pb-24 pt-10 sm:pt-14">
      <OfflineBanner />
      <h1 className="text-3xl font-semibold tracking-tight text-paper sm:text-4xl">
        Set up your interview
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Six choices decide the question bank, difficulty and report.
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-line bg-subtle px-3.5 py-2.5">
        <span className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
          Current selection
        </span>
        <p aria-live="polite" className="min-w-0 text-sm text-body">
          {summary}
        </p>
      </div>

      <Card className="mt-8 p-5 sm:p-8">
        <section aria-labelledby="role-level-heading">
          <h2
            id="role-level-heading"
            className="text-xs font-semibold uppercase tracking-[0.08em] text-muted"
          >
            Role and level
          </h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Field label="Job role" htmlFor="job-role">
              <select
                id="job-role"
                className={selectClassName}
                value={form.jobRole}
                onChange={(event) => {
                  const value = event.target.value
                  setForm({
                    ...form,
                    jobRole: isJobRole(value) ? value : '',
                  })
                }}
              >
                <option value="">Select a role</option>
                {JOB_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABELS[role]}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Experience level" htmlFor="experience-level">
              <select
                id="experience-level"
                className={selectClassName}
                value={form.experienceLevel}
                onChange={(event) => {
                  const value = event.target.value
                  if (isExperienceLevel(value)) {
                    setForm({ ...form, experienceLevel: value })
                  }
                }}
              >
                {EXPERIENCE_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {EXPERIENCE_LABELS[level]} · {levelTag(level)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </section>

        <section
          aria-labelledby="format-length-heading"
          className="mt-8 border-t border-line pt-6"
        >
          <h2
            id="format-length-heading"
            className="text-xs font-semibold uppercase tracking-[0.08em] text-muted"
          >
            Format and length
          </h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Field label="Interview type" htmlFor="interview-type">
              <select
                id="interview-type"
                className={selectClassName}
                value={form.interviewType}
                onChange={(event) => {
                  const value = event.target.value
                  if (isInterviewType(value)) {
                    setForm({ ...form, interviewType: value })
                  }
                }}
              >
                {INTERVIEW_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Difficulty" htmlFor="difficulty">
              <select
                id="difficulty"
                className={selectClassName}
                value={form.difficulty}
                onChange={(event) => {
                  const value = event.target.value
                  if (isDifficulty(value)) {
                    setForm({ ...form, difficulty: value })
                  }
                }}
              >
                {DIFFICULTIES.map((difficulty) => (
                  <option key={difficulty} value={difficulty}>
                    {DIFFICULTY_LABELS[difficulty]}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Duration" htmlFor="duration">
              <select
                id="duration"
                className={selectClassName}
                value={form.duration}
                onChange={(event) => {
                  const value = Number(event.target.value)
                  if (isDuration(value)) {
                    setForm({ ...form, duration: value })
                  }
                }}
              >
                {DURATIONS.map((duration) => (
                  <option key={duration} value={duration}>
                    {duration} minutes
                  </option>
                ))}
              </select>
            </Field>

            <Field
              label="Mode"
              htmlFor="mode"
              hint={
                form.mode === 'voice'
                  ? 'Speak your answers or type them during the interview.'
                  : 'Type your answers during the interview.'
              }
            >
              <select
                id="mode"
                className={selectClassName}
                value={form.mode}
                onChange={(event) => {
                  const value = event.target.value
                  if (isMode(value)) {
                    setForm({ ...form, mode: value })
                  }
                }}
              >
                {MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {mode === 'text' ? 'Text' : 'Voice'}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </section>

        <div className="mt-8 flex flex-col gap-4 border-t border-line pt-6">
          {authRequired ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/20 bg-danger/10 px-4 py-3">
              <p role="alert" className="text-sm text-danger">
                Sign in to start an interview.
              </p>
              <Link to="/login?next=/setup" className={ghostLink}>
                Sign in
              </Link>
            </div>
          ) : error ? (
            <p
              role="alert"
              className="rounded-lg border border-danger/20 bg-danger/10 px-4 py-3 text-sm text-danger"
            >
              {error}
            </p>
          ) : null}
          <div>
            <Button
              onClick={handleStart}
              disabled={!valid || pending}
              aria-describedby={valid ? undefined : 'start-hint'}
              className="w-full"
            >
              {pending ? 'Starting…' : 'Start interview'}
            </Button>
            {!valid ? (
              <p id="start-hint" className="mt-2 text-sm text-muted">
                Choose a job role to start
              </p>
            ) : null}
          </div>
        </div>
      </Card>
    </main>
  )
}
