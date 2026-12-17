import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { LogoMark } from '../components/LogoMark'
import { LiveLayout } from '../components/LiveLayout'
import { OfflineBanner } from '../components/OfflineBanner'
import { Button } from '../components/UI/Button'
import { IconButton } from '../components/UI/IconButton'
import { ProgressBar } from '../components/UI/ProgressBar'
import { ScoreChip } from '../components/UI/ScoreChip'
import { Waveform } from '../components/UI/Waveform'
import { formatClock, levelLabel, levelTag, typeLabel } from '../lib/format'
import {
  ApiError,
  evaluateResponse,
  getCurrentQuestion,
  getReport,
  getSession,
  startSession,
  submitResponse,
} from '../services/api'
import { cancel as cancelSpeech, isSpeechSupported, speak } from '../services/speech'
import type { SpeakResult } from '../services/speech'
import {
  isSpeechInputSupported,
  start as startSpeechInput,
  type SpeechInputHandle,
} from '../services/speechInput'
import { useInterviewStore } from '../stores/interviewStore'
import { readMuted, writeMuted } from '../lib/preferences'
import { toPercent } from '../lib/score'
import type { InterviewSession } from '../types/api'

const primaryLinkClass =
  'inline-flex min-h-11 items-center justify-center rounded-lg bg-paper px-5 text-sm font-semibold tracking-tight text-white transition-colors duration-150 hover:bg-paper/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas'

const secondaryLinkClass =
  'inline-flex min-h-11 items-center justify-center rounded-lg border border-line bg-surface px-5 text-sm font-semibold tracking-tight text-paper transition-colors duration-150 hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas'

function MicIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  )
}

function HearIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <rect x="11" y="2" width="6" height="12" rx="2" />
      <path d="M7 9l3 2.5v5L7 15z" />
      <circle cx="17" cy="12" r="1.5" />
      <circle cx="19.5" cy="12" r="1.5" />
    </svg>
  )
}

function VolumeIcon({ muted }: { muted: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <rect x="11" y="2" width="6" height="12" rx="2" />
      <path d="M7 9l3 2.5v5L7 15z" />
      {!muted ? (
        <>
          <circle cx="17" cy="12" r="1.5" />
          <circle cx="19.5" cy="12" r="1.5" />
        </>
      ) : (
        <path d="M20 5l-12 14" />
      )}
    </svg>
  )
}

function parseUtc(value: string): number {
  const hasZone = /[zZ]|[+-]\d\d:\d\d$/.test(value)
  return Date.parse(hasZone ? value : `${value}Z`)
}

export function LiveInterview() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const location = useLocation()
  const id = Number(sessionId)
  const validId = Number.isInteger(id) && id > 0

  const session = useInterviewStore((state) => state.session)
  const currentQuestion = useInterviewStore((state) => state.currentQuestion)
  const lastEvaluation = useInterviewStore((state) => state.lastEvaluation)
  const evaluationUnavailable = useInterviewStore((state) => state.evaluationUnavailable)
  const answeredCount = useInterviewStore((state) => state.answeredCount)
  const pending = useInterviewStore((state) => state.pending)
  const setSession = useInterviewStore((state) => state.setSession)
  const setCurrentQuestion = useInterviewStore((state) => state.setCurrentQuestion)
  const setLastEvaluation = useInterviewStore((state) => state.setLastEvaluation)
  const setEvaluationUnavailable = useInterviewStore((state) => state.setEvaluationUnavailable)
  const incrementAnswered = useInterviewStore((state) => state.incrementAnswered)
  const seedAnsweredCount = useInterviewStore((state) => state.seedAnsweredCount)
  const setPending = useInterviewStore((state) => state.setPending)
  const reset = useInterviewStore((state) => state.reset)

  const [answer, setAnswer] = useState('')
  const [completed, setCompleted] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [authRequired, setAuthRequired] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [questionsPlanned, setQuestionsPlanned] = useState<number | null>(null)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [speaking, setSpeaking] = useState(false)
  const [greeting, setGreeting] = useState(true)
  const [muted, setMuted] = useState(readMuted)
  const [speechBlocked, setSpeechBlocked] = useState(false)
  const [staleNotice, setStaleNotice] = useState(false)
  const [listening, setListening] = useState(false)
  const [interimTranscript, setInterimTranscript] = useState('')
  const [speechInputError, setSpeechInputError] = useState<string | null>(null)
  const [photoAvailable, setPhotoAvailable] = useState<boolean | null>(null)
  const [interviewerReply, setInterviewerReply] = useState<string | null>(null)
  const loggedFallback = useRef(false)
  const speechRun = useRef(0)
  const recognition = useRef<SpeechInputHandle | null>(null)
  const silenceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const wasListening = useRef(false)
  const speechErrorShown = useRef(false)
  const answerRef = useRef<HTMLTextAreaElement | null>(null)
  // Voice flow bookkeeping: whether this answer came from the mic, and whether
  // the next interviewer turn may reopen it.
  const answerByVoice = useRef(false)
  const autoListenNext = useRef(false)
  const spokenTurnKey = useRef<string | null>(null)
  const startListeningRef = useRef<() => void>(() => {})

  useEffect(() => {
    let active = true
    // Fall back to the logo mark when the portrait isn't available.
    fetch('/avatars/interviewer-photo.jpg', { method: 'HEAD', cache: 'no-store' })
      .then((response) => {
        const html = response.headers.get('content-type')?.includes('text/html') ?? false
        if (active) {
          setPhotoAvailable(response.ok && !html)
          if (!(response.ok && !html) && !loggedFallback.current) {
            loggedFallback.current = true
            console.warn('[avatar] interviewer photo missing, falling back to logo')
          }
        }
      })
      .catch(() => {
        if (active) {
          setPhotoAvailable(false)
          if (!loggedFallback.current) {
            loggedFallback.current = true
            console.warn('[avatar] interviewer photo missing, falling back to logo')
          }
        }
      })
    return () => {
      active = false
    }
  }, [])

  const runSpeech = useCallback(async (text: string): Promise<SpeakResult> => {
    const run = ++speechRun.current
    setSpeaking(true)
    const result = await speak(text)
    if (speechRun.current !== run) return 'cancelled'
    setSpeaking(false)
    if (result === 'blocked') setSpeechBlocked(true)
    return result
  }, [])

  const finishListening = useCallback((focusAnswer: boolean) => {
    recognition.current = null
    if (silenceTimer.current !== null) {
      clearTimeout(silenceTimer.current)
      silenceTimer.current = null
    }
    if (!wasListening.current) return
    wasListening.current = false
    setListening(false)
    setInterimTranscript('')
    if (focusAnswer) answerRef.current?.focus()
  }, [])

  const stopListening = useCallback(
    (focusAnswer = true) => {
      recognition.current?.stop()
      finishListening(focusAnswer)
    },
    [finishListening],
  )

  const resetSilenceTimer = useCallback(() => {
    if (silenceTimer.current !== null) clearTimeout(silenceTimer.current)
    silenceTimer.current = setTimeout(() => stopListening(), 3000)
  }, [stopListening])

  function startListening() {
    if (listening || !isSpeechInputSupported()) return
    setSpeechInputError(null)
    setInterimTranscript('')
    speechErrorShown.current = false
    // The app must never hear its own interviewer.
    speechRun.current += 1
    cancelSpeech()
    setSpeaking(false)
    let handle: SpeechInputHandle
    try {
      handle = startSpeechInput({
        lang: navigator.language || 'en-US',
        onInterim: (text) => {
          setInterimTranscript(text)
          resetSilenceTimer()
        },
        onFinal: (text) => {
          answerByVoice.current = true
          setAnswer((previous) => {
            const joined =
              previous.trim().length > 0 ? `${previous.trimEnd()} ${text}` : text
            return joined.slice(0, 4000)
          })
          setInterimTranscript('')
          resetSilenceTimer()
        },
        onError: (message) => {
          speechErrorShown.current = true
          setSpeechInputError(message)
        },
        onEnd: () => {
          // The browser can end on its own (network drop, long silence). Say so
          // rather than leaving a silent, unexplained stop; keep the transcript.
          if (wasListening.current && !speechErrorShown.current) {
            setSpeechInputError('Speech recognition stopped unexpectedly.')
          }
          finishListening(true)
        },
      })
    } catch {
      // The page must never think the mic is on when it never started.
      recognition.current = null
      wasListening.current = false
      setListening(false)
      setInterimTranscript('')
      setSpeechInputError('Speech recognition could not start. Type your answer.')
      return
    }
    recognition.current = handle
    wasListening.current = true
    setListening(true)
    resetSilenceTimer()
  }

  // Auto-listen calls the newest startListening without re-running the turn effect.
  useEffect(() => {
    startListeningRef.current = startListening
  })

  useEffect(() => {
    let active = true
    reset()
    setAnswer('')
    setCompleted(false)
    setLoadError(null)
    setAuthRequired(false)
    setSubmitError(null)
    setQuestionsPlanned(null)
    setGreeting(true)
    setStaleNotice(false)
    setInterviewerReply(null)
    answerByVoice.current = false
    autoListenNext.current = false

    async function load() {
      if (!validId) {
        setLoadError('This interview link is not valid.')
        return
      }
      try {
        let loaded: InterviewSession = await getSession(id)
        if (loaded.status === 'created') {
          try {
            loaded = await startSession(id)
          } catch (caught) {
            // StrictMode mounts the effect twice: the second start hits 409 because
            // the first already started it. Treat that as success.
            if (!(caught instanceof ApiError && caught.status === 409)) throw caught
            loaded = await getSession(id)
          }
        }
        if (!active) return
        setSession(loaded)

        if (loaded.status === 'completed') {
          setCompleted(true)
        } else {
          try {
            const question = await getCurrentQuestion(id)
            if (active) setCurrentQuestion(question)
          } catch (caught) {
            if (
              caught instanceof ApiError &&
              (caught.status === 409 || caught.status === 404)
            ) {
              const fresh = await getSession(id)
              if (active) {
                setSession(fresh)
                setCurrentQuestion(null)
                setCompleted(true)
              }
            } else if (active) {
              setLoadError(
                caught instanceof ApiError ? caught.detail : 'Could not load the question.',
              )
            }
          }
        }

        try {
          const report = await getReport(id)
          if (active) {
            setQuestionsPlanned(report.overall.questions_planned)
            seedAnsweredCount(report.overall.questions_answered)
          }
        } catch {
          // A failed report call only costs the progress total; show "—".
        }
      } catch (caught) {
        if (!active) return
        if (caught instanceof ApiError && caught.status === 401) {
          setAuthRequired(true)
          return
        }
        setLoadError(
          caught instanceof ApiError ? caught.detail : 'Could not load the interview.',
        )
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [
    id,
    validId,
    reset,
    setSession,
    setCurrentQuestion,
    seedAnsweredCount,
  ])

  const startedAt = session?.started_at ? parseUtc(session.started_at) : null
  useEffect(() => {
    if (startedAt === null) return
    const update = () => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)))
    }
    update()
    const timer = setInterval(update, 1000)
    return () => clearInterval(timer)
  }, [startedAt])

  useEffect(() => {
    const timer = setTimeout(() => setGreeting(false), 2500)
    return () => clearTimeout(timer)
  }, [])

  const questionId = currentQuestion?.question_id ?? null
  const questionText = currentQuestion?.question_text ?? ''
  // Reply and question are spoken as one interviewer turn, reply first.
  const spokenTurn = interviewerReply
    ? `${interviewerReply} ${questionText}`
    : questionText
  useEffect(() => {
    // While an answer is being evaluated, the old question is not a turn to speak.
    if (questionId === null || pending || muted || listening || !isSpeechSupported()) return
    // Speak each turn once; the mic opening or closing must not replay it.
    const key = `${questionId}|${interviewerReply ?? ''}`
    if (spokenTurnKey.current === key) return
    spokenTurnKey.current = key
    let active = true
    void (async () => {
      const result = await runSpeech(spokenTurn)
      if (!active || result !== 'spoken') return
      if (
        session?.mode === 'voice' &&
        !completed &&
        !muted &&
        autoListenNext.current &&
        isSpeechInputSupported()
      ) {
        startListeningRef.current()
      }
    })()
    return () => {
      active = false
      spokenTurnKey.current = null
      speechRun.current += 1
      cancelSpeech()
      setSpeaking(false)
    }
  // `listening` is deliberately read but not in deps: opening the mic cancels the
  // speech and must not replay the same turn when it closes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    questionId,
    interviewerReply,
    spokenTurn,
    pending,
    muted,
    session?.mode,
    completed,
    runSpeech,
  ])

  // Leaving the screen must always stop the voice, even if nothing is being spoken.
  useEffect(() => cancelSpeech, [])

  // Unmount is a route change: never leave the microphone open.
  useEffect(
    () => () => {
      recognition.current?.abort()
      recognition.current = null
      if (silenceTimer.current !== null) clearTimeout(silenceTimer.current)
    },
    [],
  )

  useEffect(() => {
    if (completed) stopListening(false)
  }, [completed, stopListening])

  useEffect(() => {
    if (listening && answer.length >= 4000) stopListening()
  }, [answer.length, listening, stopListening])

  function toggleMuted() {
    const next = !muted
    setMuted(next)
    writeMuted(next)
  }

  const planned = questionsPlanned
  const durationSeconds = (session?.duration ?? 0) * 60
  const timeUp = durationSeconds > 0 && elapsedSeconds >= durationSeconds
  const statusLabel = listening
    ? 'LISTENING'
    : speaking
      ? 'SPEAKING'
      : pending
        ? 'THINKING'
        : greeting
          ? 'SAYING HELLO'
          : 'READY'
  const statusTone = listening
    ? 'border-success/20 bg-success/10 text-success'
    : speaking || pending
      ? 'border-accent/20 bg-accent/10 text-accent'
      : 'border-line bg-subtle text-muted'
  const statusDot = listening
    ? 'bg-success'
    : speaking || pending
      ? 'bg-accent'
      : 'bg-muted'

  // The server owns the advance: refetching is the only reliable sync after an
  // answer (another tab may have moved on). Returns true when the session ended.
  async function loadServerQuestion(sessionId: number): Promise<boolean> {
    try {
      const next = await getCurrentQuestion(sessionId)
      setCurrentQuestion(next)
      setSpeechInputError(null)
      return false
    } catch (caught) {
      if (
        caught instanceof ApiError &&
        (caught.status === 409 || caught.status === 404)
      ) {
        const fresh = await getSession(sessionId)
        setSession(fresh)
        setCurrentQuestion(null)
        setCompleted(true)
        return true
      }
      throw caught
    }
  }

  async function handleSubmit() {
    if (!session || !currentQuestion || pending || answer.trim().length === 0) return
    stopListening(false)
    setPending(true)
    setSubmitError(null)
    setStaleNotice(false)
    setLastEvaluation(null)
    setEvaluationUnavailable(false)
    cancelSpeech()
    setSpeaking(false)
    try {
      const submitted = await submitResponse(
        session.session_id,
        currentQuestion.question_id,
        answer.trim(),
      )
      incrementAnswered()
      setAnswer('')
      // A voiced answer keeps the hands-free loop going; a typed one does not.
      autoListenNext.current = answerByVoice.current
      answerByVoice.current = false

      let reply: string | null = null
      try {
        const evaluation = await evaluateResponse(submitted.response_id)
        setLastEvaluation(evaluation)
        reply = evaluation.interviewer_reply ?? null
      } catch {
        // Evaluation never blocks the interview; the answer is already stored.
        setEvaluationUnavailable(true)
      }

      const ended = await loadServerQuestion(session.session_id)
      setInterviewerReply(ended ? null : reply)
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 409) {
        try {
          const fresh = await getSession(session.session_id)
          setSession(fresh)
          if (fresh.status === 'completed') {
            setCurrentQuestion(null)
            setCompleted(true)
          } else {
            const completedNow = await loadServerQuestion(session.session_id)
            setInterviewerReply(null)
            if (!completedNow) {
              // Keep the typed text: it belonged to the earlier question, but
              // discarding it would lose work the candidate can still reuse.
              setStaleNotice(true)
            }
            try {
              const report = await getReport(session.session_id)
              setQuestionsPlanned(report.overall.questions_planned)
              seedAnsweredCount(report.overall.questions_answered)
            } catch {
              // Keep the progress counts already on screen.
            }
          }
        } catch (recovery) {
          setStaleNotice(false)
          setSubmitError(
            recovery instanceof ApiError
              ? recovery.detail
              : 'Could not reload the current question.',
          )
        }
      } else {
        setSubmitError(
          caught instanceof ApiError ? caught.detail : 'Could not submit the answer.',
        )
      }
    } finally {
      setPending(false)
    }
  }

  if (authRequired) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-3xl flex-col justify-center px-6">
        <OfflineBanner />
        <h1 className="text-2xl font-semibold tracking-tight text-paper">
          This interview could not be loaded
        </h1>
        <p role="alert" className="mt-3 text-sm text-muted">
          Sign in to open this interview.
        </p>
        <div className="mt-8 flex gap-3">
          <Link to={`/login?next=${location.pathname}`} className={primaryLinkClass}>
            Sign in
          </Link>
          <Link to="/" className={secondaryLinkClass}>
            Home
          </Link>
        </div>
      </main>
    )
  }

  if (loadError) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-3xl flex-col justify-center px-6">
        <OfflineBanner />
        <h1 className="text-2xl font-semibold tracking-tight text-paper">
          This interview could not be loaded
        </h1>
        <p role="alert" className="mt-3 text-sm text-muted">
          {loadError}
        </p>
        <div className="mt-8 flex gap-3">
          <Link to="/setup" className={primaryLinkClass}>
            Back to setup
          </Link>
          <Link to="/" className={secondaryLinkClass}>
            Home
          </Link>
        </div>
      </main>
    )
  }

  const evaluationScores = lastEvaluation
    ? [
        lastEvaluation.correctness_score,
        lastEvaluation.understanding_score,
        lastEvaluation.completeness_score,
        lastEvaluation.reasoning_score,
        lastEvaluation.practical_application_score,
        lastEvaluation.communication_score,
      ]
    : []
  const evaluationPercent =
    evaluationScores.length > 0 &&
    evaluationScores.every((score) => Number.isFinite(score))
      ? toPercent(
          evaluationScores.reduce((sum, score) => sum + score, 0) /
            evaluationScores.length,
        )
      : null
  const liveSubline = session
    ? `${typeLabel(session.interview_type)} · ${levelLabel(session.experience_level)} (${levelTag(session.experience_level)}) · ${session.difficulty}`
    : '—'

  const evaluationCard =
    lastEvaluation || evaluationUnavailable ? (
      <div className="mb-5 rounded-xl border border-line bg-subtle p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            Feedback on question {answeredCount}
          </p>
          {evaluationPercent !== null ? <ScoreChip percent={evaluationPercent} /> : null}
        </div>
        {evaluationUnavailable ? (
          <p className="mt-2 text-sm text-warning">
            Evaluation unavailable — your answer is still saved.
          </p>
        ) : lastEvaluation ? (
          <>
            <p className="mt-2 text-sm leading-relaxed text-paper">
              {lastEvaluation.feedback}
            </p>
            <div className="mt-4 grid grid-cols-1 gap-x-5 gap-y-3 lg:grid-cols-2">
              {[
                { label: 'Correctness', score: lastEvaluation.correctness_score },
                { label: 'Understanding', score: lastEvaluation.understanding_score },
                { label: 'Completeness', score: lastEvaluation.completeness_score },
                { label: 'Reasoning', score: lastEvaluation.reasoning_score },
                {
                  label: 'Practical',
                  score: lastEvaluation.practical_application_score,
                },
                { label: 'Communication', score: lastEvaluation.communication_score },
              ].map((item) => (
                <div key={item.label} className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs text-muted">{item.label}</span>
                    <span className="text-xs font-semibold tabular-nums text-paper">
                      {item.score === null ? '—' : `${toPercent(item.score)}%`}
                    </span>
                  </div>
                  <ProgressBar
                    value={item.score ?? 0}
                    max={10}
                    label={`${item.label} score`}
                  />
                </div>
              ))}
            </div>
            {lastEvaluation.missing_concepts.length > 0 ? (
              <p className="mt-4 text-sm text-muted">
                Your answer didn't mention:{' '}
                {lastEvaluation.missing_concepts.join(', ')}.
              </p>
            ) : null}
          </>
        ) : null}
      </div>
    ) : null

  return (
    <LiveLayout>
      <header className="fixed inset-x-0 top-0 z-40 h-16 border-b border-line bg-surface print:hidden">
        <div className="mx-auto grid h-full w-full max-w-6xl grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-1.5 px-3 sm:gap-2 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
            <Link
              to="/"
              className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-1 text-[13px] font-semibold tracking-tight text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas sm:gap-2 sm:text-sm"
            >
              <LogoMark size={24} />
              <span>InterviewSim</span>
            </Link>
            <span aria-hidden="true" className="hidden h-4 w-px shrink-0 bg-line sm:block" />
            <p aria-hidden="true" className="hidden truncate text-xs text-muted sm:block">
              {liveSubline}
            </p>
          </div>

          <h1 className="sr-only">{liveSubline === '—' ? 'Interview' : liveSubline}</h1>

          <p className="whitespace-nowrap text-xs font-medium tabular-nums text-muted">
            Question {Math.min(answeredCount + 1, planned ?? answeredCount + 1)} /{' '}
            {planned ?? '—'}
          </p>

          <div className="flex shrink-0 flex-col items-end justify-center justify-self-end gap-0.5">
            <span
              className={`font-mono text-xs font-medium tabular-nums sm:text-sm ${
                timeUp ? 'text-warning' : 'text-paper'
              }`}
            >
              {/* Past the time budget the clock holds at the total instead of overrunning. */}
              {formatClock(
                durationSeconds > 0
                  ? Math.min(elapsedSeconds, durationSeconds)
                  : elapsedSeconds,
              )}{' '}
              / {formatClock(durationSeconds)}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${
                listening ? 'text-success' : 'text-muted'
              }`}
            >
              <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${statusDot}`} />
              {statusLabel}
            </span>
          </div>
        </div>
      </header>

      <main className="px-4 pb-24 pt-24 sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-6xl">
          <OfflineBanner />
          <div className="grid gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:gap-5">
            <section
              aria-label="Interviewer"
              className="relative flex flex-col self-start rounded-xl border border-line bg-surface p-5 pt-16 sm:p-6"
            >
              <div className="absolute right-4 top-4 flex gap-2">
                {isSpeechSupported() && (
                  <IconButton
                    aria-label="Hear the question"
                    disabled={!currentQuestion || speaking || muted}
                    onClick={() => void runSpeech(spokenTurn)}
                  >
                    <HearIcon />
                  </IconButton>
                )}
                <IconButton
                  aria-label={muted ? 'Unmute interviewer' : 'Mute interviewer'}
                  onClick={toggleMuted}
                >
                  <VolumeIcon muted={muted} />
                </IconButton>
              </div>

              <div className="flex flex-col items-center text-center">
                <div className="flex h-36 w-36 shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-subtle">
                  {photoAvailable === true ? (
                    <img
                      src="/avatars/interviewer-photo.jpg"
                      alt="AI Interviewer"
                      className="h-full w-full object-cover object-center"
                      onError={() => setPhotoAvailable(false)}
                    />
                  ) : photoAvailable === false ? (
                    <LogoMark size={56} />
                  ) : null}
                </div>
                <p className="mt-3 text-sm font-semibold tracking-tight text-paper">
                  AI Interviewer
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3">
                <Waveform active={speaking || listening} bars={7} />
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] ${statusTone}`}
                >
                  <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${statusDot}`} />
                  {statusLabel}
                </span>
              </div>

              {questionText || interviewerReply ? (
                <div className="mt-4 rounded-xl border border-line bg-subtle p-4">
                  {interviewerReply ? (
                    <>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                        Reply
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-body">
                        {interviewerReply}
                      </p>
                    </>
                  ) : null}
                  {questionText ? (
                    <p
                      className={`${
                        interviewerReply ? 'mt-3' : ''
                      } text-base font-medium leading-relaxed text-paper`}
                    >
                      {questionText}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {staleNotice && (
                <p className="mt-3 text-sm text-muted">
                  That question was already answered — here is the current question.
                </p>
              )}
              {speechBlocked && !muted ? (
                <p className="mt-2 text-xs text-muted">
                  Your browser blocked autoplay. Press “Hear the question”.
                </p>
              ) : null}
            </section>

            <section className="flex min-h-[26rem] flex-col rounded-xl border border-line bg-surface p-5 sm:p-6">
              {completed ? (
                <div className="flex flex-1 flex-col items-center justify-center text-center">
                  <h2 className="text-2xl font-semibold tracking-tight text-paper">
                    Interview complete
                  </h2>
                  <p className="mt-3 text-base text-muted">
                    You answered {answeredCount} of {planned ?? '?'} questions.
                    The report turns those answers into topics to review.
                  </p>
                  <div className="mt-8 flex flex-wrap justify-center gap-3">
                    <Link to={`/report/${id}`} className={primaryLinkClass}>
                      View report
                    </Link>
                    <Link to="/setup" className={secondaryLinkClass}>
                      Start another
                    </Link>
                  </div>
                </div>
              ) : currentQuestion ? (
                <>
                  {evaluationCard}
                  <div className="flex flex-1 flex-col">
                    <div className="mb-3 flex items-baseline justify-between gap-3">
                      <h2 className="text-base font-semibold tracking-tight text-paper">
                        Your Response
                      </h2>
                      {session?.mode === 'voice' ? (
                        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                          Voice
                        </span>
                      ) : null}
                    </div>

                    <label
                      htmlFor="answer"
                      className="mb-1.5 block text-sm font-medium text-paper"
                    >
                      Or type your answer:
                    </label>
                    <textarea
                      id="answer"
                      ref={answerRef}
                      value={answer}
                      maxLength={4000}
                      rows={6}
                      disabled={pending}
                      onChange={(event) => setAnswer(event.target.value)}
                      onKeyDown={(event) => {
                        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                          event.preventDefault()
                          void handleSubmit()
                        }
                      }}
                      className="min-h-44 w-full flex-1 resize-y rounded-lg border border-line bg-surface p-3.5 font-mono text-sm leading-relaxed text-paper transition-colors duration-150 placeholder:text-muted focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:opacity-60"
                      placeholder="Type your answer. Ctrl+Enter submits."
                    />

                    <div className="mt-2 flex items-center justify-between gap-4">
                      <span className="text-xs text-muted">
                        {answer.length > 3600 ? `${answer.length} / 4000` : 'Ctrl+Enter submits'}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {session?.mode === 'voice' && isSpeechInputSupported() ? (
                          <Button
                            variant="secondary"
                            aria-pressed={listening}
                            onClick={() => (listening ? stopListening() : startListening())}
                          >
                            {!listening ? <MicIcon /> : null}
                            {listening ? 'Stop Recording' : 'Record Answer'}
                          </Button>
                        ) : null}
                      </div>
                      <Button
                        onClick={() => void handleSubmit()}
                        disabled={pending || answer.trim().length === 0}
                      >
                        {pending ? 'Submitting…' : 'Submit answer'}
                      </Button>
                    </div>

                    {session?.mode === 'voice' && isSpeechInputSupported() ? (
                      <div className="mt-2 flex min-h-6 flex-wrap items-center gap-2 text-sm text-muted">
                        {listening ? <Waveform active /> : null}
                        <p aria-live="polite">
                          {interimTranscript ||
                            (listening ? 'Listening…' : 'Tap to record your answer')}
                        </p>
                      </div>
                    ) : null}
                    {session?.mode === 'voice' && !isSpeechInputSupported() ? (
                      <p className="mt-2 text-sm text-muted">
                        Voice input isn't supported in this browser. Type your answer.
                      </p>
                    ) : null}
                    {speechInputError ? (
                      <p role="alert" className="mt-2 text-sm text-danger">
                        {speechInputError}
                      </p>
                    ) : null}
                    {session?.mode === 'voice' ? (
                      <p className="mt-2 text-xs text-muted">
                        Speech is processed by your browser's speech service. Audio is not
                        stored by this app.
                      </p>
                    ) : null}
                    {submitError ? (
                      <p role="alert" className="mt-3 text-sm text-danger">
                        {submitError}
                      </p>
                    ) : null}
                  </div>
                </>
              ) : (
                <div className="flex flex-1 items-center justify-center">
                  <p className="text-sm text-muted">Loading the next question…</p>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </LiveLayout>
  )
}
