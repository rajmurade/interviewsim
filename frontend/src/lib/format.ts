const TOPIC_LABELS: Record<string, string> = {
  oop: 'OOP',
  apis: 'APIs',
}

const ROLE_LABELS: Record<string, string> = {
  python: 'Python Developer',
  frontend: 'Frontend Developer',
  backend: 'Backend Developer',
  fullstack: 'Full Stack Developer',
  data_analyst: 'Data Analyst',
  data_scientist: 'Data Scientist',
  ml_engineer: 'Machine Learning Engineer',
}

const LEVEL_LABELS: Record<string, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
}

const TYPE_LABELS: Record<string, string> = {
  technical: 'Technical interview',
  hr: 'HR interview',
  behavioural: 'Behavioural interview',
  coding: 'Coding interview',
  mixed: 'Mixed interview',
}

const LEVEL_TAGS: Record<string, string> = {
  beginner: 'L3',
  intermediate: 'L5',
  advanced: 'L7',
}

const MODE_LABELS: Record<string, string> = {
  text: 'Text',
  voice: 'Voice',
}

function titleCase(value: string): string {
  const spaced = value.replaceAll('_', ' ')
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

/** Turn a stored topic id into label text. */
export function topicLabel(value: string): string {
  return TOPIC_LABELS[value] ?? titleCase(value)
}

/** Turn a stored job role id into label text. */
export function roleLabel(value: string): string {
  return ROLE_LABELS[value] ?? titleCase(value)
}

/** Turn a stored experience level id into label text. */
export function levelLabel(value: string): string {
  return LEVEL_LABELS[value] ?? titleCase(value)
}

/** Display-only seniority tag for a stored experience level. */
export function levelTag(level: string): string {
  return LEVEL_TAGS[level] ?? level
}

/** Turn a stored interview type id into label text. */
export function typeLabel(value: string): string {
  return TYPE_LABELS[value] ?? titleCase(value)
}

/** Turn a stored interview mode id into label text. */
export function modeLabel(value: string): string {
  return MODE_LABELS[value] ?? titleCase(value)
}

function parseUtc(value: string): Date {
  const hasZone = /[zZ]|[+-]\d\d:\d\d$/.test(value)
  return new Date(hasZone ? value : `${value}Z`)
}

/** "14 Dec 2026" in the visitor's locale, or an em dash when absent. */
export function formatDate(value: string | null): string {
  if (!value) return '—'
  const date = parseUtc(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

/** "14 Dec" for chart axis ticks. */
export function formatShortDate(value: string | null): string {
  if (!value) return ''
  const date = parseUtc(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

/** "mm:ss" clock for elapsed and total interview time. */
export function formatClock(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) ? Math.max(0, Math.floor(totalSeconds)) : 0
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}
