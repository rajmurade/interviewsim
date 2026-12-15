import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { avatarStateFor } from '../avatar/state'
import type { AvatarState } from '../avatar/state'
import { Avatar } from '../components/Avatar/Avatar'
import { LogoMark } from '../components/LogoMark'
import { LiveLayout } from '../components/LiveLayout'
import { OfflineBanner } from '../components/OfflineBanner'
import { Button } from '../components/UI/Button'
import { IconButton } from '../components/UI/IconButton'
import { Waveform } from '../components/UI/Waveform'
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

const AVATAR_LABELS: Record<AvatarState, string> = {
  idle: 'Ready',
  listening: 'Listening',
  thinking: 'Thinking',
  speaking: 'Speaking',
  greeting: 'Saying hello',
  waiting: 'Standing by',
}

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

const TYPE_LABELS: Record<string, string> = {
  technical: 'Technical interview',
  hr: 'HR interview',
  behavioural: 'Behavioural interview',
  coding: 'Coding interview',
  mixed: 'Mixed interview',
}

function parseUtc(value: string): number {
  const hasZone = /[zZ]|[+-]\d\d:\d\d$/.test(value)
  return Date.parse(hasZone ? value : `${value}Z`)
}

function formatTimer(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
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
  const [answerFocused, setAnswerFocused] = useState(false)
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
    // Fall back to the 3D VRM avatar when the portrait isn't available.
    fetch('/avatars/interviewer-photo.jpg', { method: 'HEAD', cache: 'no-store' })
      .then((response) => {
        const html = response.headers.get('content-type')?.includes('text/html') ?? false
        if (active) {
          setPhotoAvailable(response.ok && !html)
          if (!(response.ok && !html) && !loggedFallback.current) {
            loggedFallback.current = true
            console.warn('[avatar] interviewer photo missing, falling back to VRM')
          }
        }
      })
      .catch(() => {
        if (active) {
          setPhotoAvailable(false)
          if (!loggedFallback.current) {
            loggedFallback.current = true
            console.warn('[avatar] interviewer photo missing, falling back to VRM')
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
  const avatarState = avatarStateFor({
    completed,
    pending,
    listening: answerFocused || listening,
    speaking,
    greeting,
  })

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
        <div className="mt-8 flex gap-4">
          <Link
            to={`/login?next=${location.pathname}`}
            className="inline-flex min-h-11 items-center rounded-md bg-amber px-5 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-amber-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
          >
            Sign in
          </Link>
          <Link
            to="/"
            className="inline-flex min-h-11 items-center rounded-md border border-line px-5 text-sm font-semibold text-paper transition-colors duration-150 hover:border-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
          >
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
        <p role="alert" className="mt-3 text-sm text-muted">{loadError}</p>
        <div className="mt-8 flex gap-4">
          <Link
            to="/setup"
            className="inline-flex min-h-11 items-center rounded-md bg-amber px-5 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-amber-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
          >
            Back to setup
          </Link>
          <Link
            to="/"
            className="inline-flex min-h-11 items-center rounded-md border border-line px-5 text-sm font-semibold text-paper transition-colors duration-150 hover:border-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
          >
            Home
          </Link>
        </div>
      </main>
    )
  }

  const portrait =
    photoAvailable === null ? null : photoAvailable ? (
      <img
        src="/avatars/interviewer-photo.jpg"
        alt=""
        className={`h-full w-full object-cover object-position-center ${
          speaking ? 'ken-burns' : ''
        }`}
      />
    ) : (
      <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center">
        <Avatar state={avatarState} />
      </div>
    )

  const evaluationCard =
    lastEvaluation || evaluationUnavailable ? (
      <div className="mb-6 rounded-xl border border-line bg-panel-strong/50 p-4">
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
          Feedback on question {answeredCount}
        </h2>
        {evaluationUnavailable ? (
          <p className="mt-2 text-sm text-warning">
            Evaluation unavailable — your answer is still saved.
          </p>
        ) : lastEvaluation ? (
          <>
            <p className="mt-2 text-sm leading-relaxed text-paper">
              {lastEvaluation.feedback}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-x-1 gap-y-3 sm:grid-cols-3">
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
                <div key={item.label} className="flex flex-col items-baseline gap-1">
                  <span className="text-xs text-muted">{item.label}</span>
                  <span className="text-sm font-semibold tabular-nums text-paper">
                    {item.score === null ? '—' : `${toPercent(item.score)}%`}
                  </span>
                </div>
              ))}
            </div>
            {lastEvaluation.missing_concepts.length > 0 ? (
              <p className="mt-3 text-sm text-muted">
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
      <header
        className="fixed inset-x-0 top-0 z-40 flex w-full items-center justify-between gap-4 border-b border-line bg-panel-strong/80 px-4 py-3 backdrop-blur-sm text-paper"
      >
        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
          >
            <LogoMark size={22} />
            <span className="hidden sm:inline">InterviewSim</span>
          </Link>
          <h1 className="text-sm font-medium text-paper">
            {session
              ? `${TYPE_LABELS[session.interview_type] ?? session.interview_type} · ${
                  session.difficulty
                }`
              : '—'}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`font-mono tabular-nums text-xl ${
              timeUp ? 'text-warning' : 'text-paper'
            }`}
          >
            {formatTimer(elapsedSeconds)}
          </span>
          <span className="text-sm text-muted">
            Question {Math.min(answeredCount + 1, planned ?? answeredCount + 1)} /{' '}
            {planned ?? '—'}
          </span>
        </div>
      </header>
      <main className="pt-20 px-4 pb-24 sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-6xl">
          <OfflineBanner />
          <div className="grid gap-4 md:grid-cols-[1.5fr_1fr]">
            <section
              aria-label="Interviewer"
              className="flex flex-col self-start overflow-hidden rounded-2xl border border-line bg-panel"
            >
              <div className="relative w-full aspect-[16/10] overflow-hidden rounded-2xl border border-line/50">
                {portrait}
                {speaking && (
                  <div
                    className="absolute inset-0 rounded-2xl border-2 border-amber/40 pointer-events-none animate-pulse"
                    aria-hidden="true"
                  />
                )}
                {questionText && (
                  <div className="absolute bottom-4 left-4 max-w-[24rem]">
                    <div className="rounded-xl bg-ink/90 border border-line/60 p-3 text-paper backdrop-blur-md shadow-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <Waveform active={speaking} />
                        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
                          {AVATAR_LABELS[avatarState]}
                        </span>
                      </div>
                      {interviewerReply ? (
                        <p className="mb-1 text-xs leading-relaxed text-muted line-clamp-2">
                          {interviewerReply}
                        </p>
                      ) : null}
                      <p className="text-sm leading-relaxed line-clamp-3">
                        {questionText}
                      </p>
                    </div>
                  </div>
                )}
                <div className="absolute top-4 right-4 flex flex-col gap-2">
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
              </div>
              {staleNotice && (
                <p className="px-4 pt-2 text-sm text-muted">
                  That question was already answered — here is the current question.
                </p>
              )}
              {speechBlocked && !muted ? (
                <p className="px-4 pb-2 text-xs text-muted">
                  Your browser blocked autoplay. Press “Hear the question”.
                </p>
              ) : null}
            </section>

            <section
              className="flex min-h-[26rem] flex-col rounded-2xl border border-line bg-panel p-5 lg:p-6"
            >
              {completed ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center">
                  <h2 className="text-2xl font-semibold tracking-tight text-paper">
                    Interview complete
                  </h2>
                  <p className="mt-3 text-base text-muted">
                    You answered {answeredCount} of {planned ?? '?'} questions.
                    The report turns those answers into topics to review.
                  </p>
                  <div className="mt-8 flex flex-wrap gap-4 justify-center">
                    <Link
                      to={`/report/${id}`}
                      className="inline-flex min-h-11 items-center rounded-md bg-amber px-5 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-amber-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
                    >
                      View report
                    </Link>
                    <Link
                      to="/setup"
                      className="inline-flex min-h-11 items-center rounded-md border border-line px-5 text-sm font-semibold text-paper transition-colors duration-150 hover:border-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
                    >
                      Start another
                    </Link>
                  </div>
                </div>
              ) : currentQuestion ? (
                <>
                  {evaluationCard}
                  <div className="flex-1 flex flex-col">
                    <div className="flex items-baseline justify-between gap-3 mb-4">
                      <h2 className="text-base font-semibold tracking-tight text-paper">
                        Your Response
                      </h2>
                      {session?.mode === 'voice' ? (
                        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
                          Voice
                        </span>
                      ) : null}
                    </div>

                    {session?.mode === 'voice' && isSpeechInputSupported() ? (
                      <div className="flex flex-col items-center gap-3">
                        <button
                          type="button"
                          aria-label={listening ? 'Stop listening' : 'Speak your answer'}
                          aria-pressed={listening}
                          onClick={() => (listening ? stopListening() : startListening())}
                          className="relative h-18 w-18 shrink-0 rounded-full border border-line bg-panel-strong text-paper transition-colors duration-150 hover:border-muted hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
                        >
                          <MicIcon />
                          {listening && (
                            <div
                              className="absolute inset-0 rounded-full bg-amber/20 animate-pulse"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                        <p className="text-sm text-muted">
                          {interimTranscript || (listening ? 'Listening…' : 'Tap to speak your answer')}
                        </p>
                        {listening && <Waveform active />}
                        {speechInputError ? (
                          <p role="alert" className="mt-1 text-sm text-amber">
                            {speechInputError}
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                    {session?.mode === 'voice' && !isSpeechInputSupported() ? (
                      <p className="mt-2 text-sm text-muted">
                        Voice input isn't supported in this browser. Type your answer.
                      </p>
                    ) : null}

                    <div className="mt-4 flex-1 flex flex-col">
                      <label htmlFor="answer" className="text-sm font-medium text-paper block mb-1">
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
                        onFocus={() => setAnswerFocused(true)}
                        onBlur={() => setAnswerFocused(false)}
                        onKeyDown={(event) => {
                          if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                            event.preventDefault()
                            void handleSubmit()
                          }
                        }}
                        className="flex-1 resize-y rounded-md border border-line bg-ink p-3 text-sm leading-relaxed text-paper transition-colors duration-150 focus-visible:border-amber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink disabled:opacity-60"
                        placeholder="Type your answer. Ctrl+Enter submits."
                      />
                      <div className="mt-2 flex items-center justify-between gap-4">
                        <span className="text-xs text-muted">
                          {answer.length > 3600 ? `${answer.length} / 4000` : 'Ctrl+Enter submits'}
                        </span>
                        <div className="flex gap-2">
                          {session?.mode === 'voice' && listening ? (
                            <Button
                              onClick={() => stopListening()}
                              className="border border-danger text-danger hover:bg-danger/10 hover:text-danger focus-visible:ring-danger"
                            >
                              Stop Recording
                            </Button>
                          ) : null}
                          <Button
                            onClick={() => void handleSubmit()}
                            disabled={pending || answer.trim().length === 0}
                          >
                            {pending ? 'Submitting…' : 'Submit answer'}
                          </Button>
                        </div>
                      </div>
                      {session?.mode === 'voice' ? (
                        <p className="mt-2 text-xs text-muted">
                          Speech is processed by your browser's speech service. Audio is not
                          stored by this app.
                        </p>
                      ) : null}
                      {submitError ? (
                        <p role="alert" className="mt-3 text-sm text-amber">{submitError}</p>
                      ) : null}
                    </div>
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
