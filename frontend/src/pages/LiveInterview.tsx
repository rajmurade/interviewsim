import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { avatarStateFor } from '../avatar/state'
import type { AvatarState } from '../avatar/state'
import { Avatar } from '../components/Avatar/Avatar'
import { OfflineBanner } from '../components/OfflineBanner'
import { Button } from '../components/UI/Button'
import { ProgressBar } from '../components/UI/ProgressBar'
import { ScoreBadge } from '../components/UI/ScoreBadge'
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
import {
  isSpeechInputSupported,
  start as startSpeechInput,
  type SpeechInputHandle,
} from '../services/speechInput'
import { useInterviewStore } from '../stores/interviewStore'
import type { InterviewSession } from '../types/api'

const MUTE_KEY = 'interviewsim.muted'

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
      className="h-4 w-4"
    >
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  )
}

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === 'true'
  } catch {
    return false
  }
}

const TYPE_LABELS: Record<string, string> = {
  technical: 'Technical interview',
  hr: 'HR interview',
  behavioural: 'Behavioural interview',
  coding: 'Coding interview',
  mixed: 'Mixed interview',
}

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  adaptive: 'Adaptive',
}

function parseUtc(value: string): number {
  const hasZone = /[zZ]|[+-]\d\d:\d\d$/.test(value)
  return Date.parse(hasZone ? value : `${value}Z`)
}

function formatTimer(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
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
  const speechRun = useRef(0)
  const recognition = useRef<SpeechInputHandle | null>(null)
  const silenceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const wasListening = useRef(false)
  const speechErrorShown = useRef(false)
  const answerRef = useRef<HTMLTextAreaElement | null>(null)

  const runSpeech = useCallback(async (text: string) => {
    const run = ++speechRun.current
    setSpeaking(true)
    const result = await speak(text)
    if (speechRun.current !== run) return
    setSpeaking(false)
    if (result === 'blocked') setSpeechBlocked(true)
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
  useEffect(() => {
    if (questionId === null || muted || listening || !isSpeechSupported()) return
    void runSpeech(questionText)
    return () => {
      speechRun.current += 1
      cancelSpeech()
      setSpeaking(false)
    }
  }, [questionId, questionText, muted, listening, runSpeech])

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
    try {
      localStorage.setItem(MUTE_KEY, String(next))
    } catch {
      // Private mode without storage: the choice just does not persist.
    }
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

      try {
        const evaluation = await evaluateResponse(submitted.response_id)
        setLastEvaluation(evaluation)
      } catch {
        // Evaluation never blocks the interview; the answer is already stored.
        setEvaluationUnavailable(true)
      }

      await loadServerQuestion(session.session_id)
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
            className="inline-flex min-h-11 items-center rounded-md bg-amber px-5 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-[#eeb45c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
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
        <p role="alert" className="mt-3 text-sm text-muted">
          {loadError}
        </p>
        <div className="mt-8 flex gap-4">
          <Link
            to="/setup"
            className="inline-flex min-h-11 items-center rounded-md bg-amber px-5 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-[#eeb45c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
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

  return (
    <main className="mx-auto max-w-6xl px-6 pb-20 pt-8">
      <OfflineBanner />
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber">
        Live interview
      </p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-paper sm:text-3xl">
        {session ? TYPE_LABELS[session.interview_type] ?? session.interview_type : 'Interview'}
      </h1>

      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-5">
        <section
          aria-label="Interviewer"
          className="flex flex-col overflow-hidden rounded-md border border-line bg-panel"
        >
          <div className="h-[15rem] border-b border-line bg-panel-strong sm:h-[18rem] lg:h-[22rem]">
            <Avatar state={avatarState} />
          </div>
          <div className="px-5 py-3">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
              <div>
                <p className="text-base font-semibold text-paper">Alex</p>
                <p aria-live="polite" className="text-sm text-muted">
                  <span className="mr-2 inline-block h-2 w-2 rounded-full bg-amber align-middle" />
                  {AVATAR_LABELS[avatarState]}
                </p>
              </div>
              {isSpeechSupported() ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void runSpeech(questionText)}
                    disabled={!currentQuestion || speaking || muted}
                    className="inline-flex min-h-11 items-center rounded-md border border-line px-3 text-xs font-semibold text-paper transition-colors duration-150 hover:border-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Hear the question
                  </button>
                  <button
                    type="button"
                    aria-pressed={muted}
                    onClick={toggleMuted}
                    className="inline-flex min-h-11 items-center rounded-md border border-line px-3 text-xs font-semibold text-paper transition-colors duration-150 hover:border-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
                  >
                    {muted ? 'Unmute interviewer' : 'Mute interviewer'}
                  </button>
                </div>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-muted">
              Interviewer · {TYPE_LABELS[session?.interview_type ?? ''] ?? 'Interview'}
            </p>
            {speechBlocked && !muted ? (
              <p className="mt-2 text-xs text-muted">
                Your browser blocked autoplay. Press “Hear the question”.
              </p>
            ) : null}
          </div>
          <div className="grid grid-cols-3 gap-3 border-t border-line px-5 py-2.5">
            <div>
              <span className="text-xs uppercase tracking-[0.16em] text-muted">Time</span>
              <p className="mt-1 font-mono text-sm tabular-nums text-paper">
                {formatTimer(elapsedSeconds)}
              </p>
              {timeUp ? <p className="mt-1 text-xs text-amber">Time is up</p> : null}
            </div>
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                <span className="text-xs uppercase tracking-[0.16em] text-muted">Progress</span>
                <span className="text-xs tabular-nums text-paper">
                  {answeredCount} / {planned ?? '—'}
                </span>
              </div>
              <div className="mt-2">
                <ProgressBar
                  value={answeredCount}
                  max={planned ?? 0}
                  label="Interview progress"
                />
              </div>
            </div>
            <div>
              <span className="text-xs uppercase tracking-[0.16em] text-muted">Session</span>
              <p className="mt-1 text-sm text-paper">
                {DIFFICULTY_LABELS[session?.difficulty ?? ''] ?? session?.difficulty ?? '—'}
                {' · '}
                {session?.mode === 'voice' ? 'Voice' : 'Text'}
              </p>
            </div>
          </div>
        </section>

        <section className="flex min-h-[26rem] flex-col rounded-md border border-line bg-panel p-4 sm:p-5 lg:p-6">
          {completed ? (
            <div className="flex flex-1 flex-col justify-center">
              <h2 className="text-2xl font-semibold tracking-tight text-paper">
                Interview complete
              </h2>
              <p className="mt-3 text-base text-muted">
                You answered {answeredCount} of {planned ?? '?'} questions.
                The report turns those answers into topics to review.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  to={`/report/${id}`}
                  className="inline-flex min-h-11 items-center rounded-md bg-amber px-5 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-[#eeb45c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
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
              {lastEvaluation || evaluationUnavailable ? (
                <div className="mb-6 border-b border-line pb-5">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                    Feedback on question {answeredCount}
                  </h2>
                  {evaluationUnavailable ? (
                    <p className="mt-2 text-sm text-muted">
                      Evaluation unavailable — your answer is still saved.
                    </p>
                  ) : lastEvaluation ? (
                    <>
                      <p className="mt-2 text-sm leading-relaxed text-paper">
                        {lastEvaluation.feedback}
                      </p>
                      <div className="mt-3 grid grid-cols-2 gap-x-6 sm:grid-cols-3">
                        <ScoreBadge
                          label="Correctness"
                          score={lastEvaluation.correctness_score}
                        />
                        <ScoreBadge
                          label="Understanding"
                          score={lastEvaluation.understanding_score}
                        />
                        <ScoreBadge
                          label="Completeness"
                          score={lastEvaluation.completeness_score}
                        />
                        <ScoreBadge label="Reasoning" score={lastEvaluation.reasoning_score} />
                        <ScoreBadge
                          label="Practical"
                          score={lastEvaluation.practical_application_score}
                        />
                        <ScoreBadge
                          label="Communication"
                          score={lastEvaluation.communication_score}
                        />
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
              ) : null}
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                  Question {answeredCount + 1}
                </span>
                <span className="text-xs text-muted">
                  {currentQuestion.topic.replaceAll('_', ' ')} · {currentQuestion.difficulty}
                </span>
              </div>
              <p
                aria-live="polite"
                className="mt-4 text-xl font-medium leading-snug tracking-tight text-paper sm:text-2xl"
              >
                {currentQuestion.question_text}
              </p>
              {staleNotice ? (
                <p className="mt-3 text-sm text-muted">
                  That question was already answered — here is the current question.
                </p>
              ) : null}

              <div className="mt-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label htmlFor="answer" className="text-sm font-medium text-paper">
                    Your answer
                  </label>
                  {session?.mode === 'voice' && isSpeechInputSupported() ? (
                    <button
                      type="button"
                      aria-pressed={listening}
                      onClick={() => {
                        if (listening) stopListening()
                        else startListening()
                      }}
                      className="inline-flex min-h-11 items-center gap-2 rounded-md bg-amber px-3 text-xs font-semibold text-ink transition-colors duration-150 hover:bg-[#eeb45c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
                    >
                      <MicIcon />
                      {listening ? 'Stop listening' : 'Speak your answer'}
                    </button>
                  ) : null}
                </div>
                {session?.mode === 'voice' && !isSpeechInputSupported() ? (
                  <p className="mt-2 text-sm text-muted">
                    Voice input isn't supported in this browser. Type your answer.
                  </p>
                ) : null}
                {session?.mode === 'voice' ? (
                  <p aria-live="polite" className="mt-2 min-h-5 text-sm text-muted">
                    {interimTranscript || (listening ? 'Listening…' : '')}
                  </p>
                ) : null}
                {speechInputError ? (
                  <p role="alert" className="mt-2 text-sm text-amber">
                    {speechInputError}
                  </p>
                ) : null}
                <textarea
                  id="answer"
                  ref={answerRef}
                  value={answer}
                  maxLength={4000}
                  rows={5}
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
                  className="mt-2 w-full resize-y rounded-md border border-line bg-ink p-3 text-sm leading-relaxed text-paper transition-colors duration-150 focus-visible:border-amber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink disabled:opacity-60"
                  placeholder="Type your answer. Ctrl+Enter submits."
                />
                <div className="mt-2 flex items-center justify-between gap-4">
                  <span className="text-xs text-muted">
                    {answer.length > 3600 ? `${answer.length} / 4000` : 'Ctrl+Enter submits'}
                  </span>
                  <Button
                    onClick={() => void handleSubmit()}
                    disabled={pending || answer.trim().length === 0}
                  >
                    {pending ? 'Submitting…' : 'Submit answer'}
                  </Button>
                </div>
                {session?.mode === 'voice' ? (
                  <p className="mt-2 text-xs text-muted">
                    Speech is processed by your browser's speech service. Audio is not
                    stored by this app.
                  </p>
                ) : null}
                {submitError ? (
                  <p role="alert" className="mt-3 text-sm text-amber">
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
    </main>
  )
}
