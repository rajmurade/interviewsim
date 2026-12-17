import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { OfflineBanner } from '../components/OfflineBanner'
import { LogoMark } from '../components/LogoMark'
import { Card } from '../components/UI/Card'
import { Waveform } from '../components/UI/Waveform'
import { listSessions } from '../services/api'
import type { InterviewSession } from '../types/api'

const highlights = [
  {
    label: 'Real-time Voice & Text',
    text: 'Speak or type every answer.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5" aria-hidden="true">
        <rect x="9" y="3.5" width="6" height="11" rx="3" />
        <path d="M6 11.5a6 6 0 0 0 12 0M12 17.5v3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    label: 'FAANG L3-L7 Rubrics',
    text: 'Calibrated to real interview loops.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5" aria-hidden="true">
        <path d="m12 4 8 4-8 4-8-4 8-4Z" strokeLinejoin="round" />
        <path d="m4.5 12 7.5 3.8 7.5-3.8M4.5 16l7.5 3.8 7.5-3.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: 'Instant AI Feedback',
    text: 'Every answer scored in seconds.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5" aria-hidden="true">
        <path d="M13 3.5 5.5 13H11l-1 7.5L17.5 11H12l1-7.5Z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: 'Deep Performance Analytics',
    text: 'Track score trends and weak topics.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5" aria-hidden="true">
        <path d="M4 19.5h16" strokeLinecap="round" />
        <path d="M7 19.5v-5M12 19.5V8M17 19.5v-8" strokeLinecap="round" />
      </svg>
    ),
  },
]

const features = [
  {
    title: 'Adaptive interviewing',
    text: 'Questions and difficulty follow how you answer.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5" aria-hidden="true">
        <path d="M4 7h10M18 7h2M4 17h2M10 17h10" strokeLinecap="round" />
        <circle cx="16" cy="7" r="2" />
        <circle cx="8" cy="17" r="2" />
      </svg>
    ),
  },
  {
    title: 'Rubric scoring across six dimensions',
    text: 'Every answer is checked against the same rubric.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5" aria-hidden="true">
        <rect x="5" y="4" width="14" height="17" rx="2.5" />
        <path d="m9 12 2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    title: 'Per-topic report',
    text: 'See strong topics and what to revise next.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5" aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="2.5" />
        <path d="M8 9h8M8 13h8M8 17h4" strokeLinecap="round" />
      </svg>
    ),
  },
]

const steps = [
  {
    title: 'Set up in six choices',
    text: 'Role, level, type, difficulty, length and mode.',
  },
  {
    title: 'Answer by typing or voice',
    text: 'The interviewer asks one question at a time.',
  },
  {
    title: 'Get a scored report',
    text: 'Finish with scores and a per-topic breakdown.',
  },
]

export function Home() {
  const [sessions, setSessions] = useState<InterviewSession[] | null>(null)
  const [portraitFailed, setPortraitFailed] = useState(false)

  useEffect(() => {
    let active = true
    listSessions()
      .then((loaded) => {
        if (active) setSessions(loaded)
      })
      .catch(() => {
        // Signed-out visitors still get the landing page; no resume link.
      })
    return () => {
      active = false
    }
  }, [])

  const continueId =
    sessions?.find((session) => session.status === 'in_progress')?.session_id ?? null

  return (
    <main className="overflow-hidden pb-24">
      <div className="mx-auto w-full max-w-6xl px-6 pt-6">
        <OfflineBanner />
      </div>

      <section className="relative">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-6 pb-14 pt-14 md:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] md:gap-10 lg:gap-16 lg:pb-20 lg:pt-20">
          <div>
            <h1 className="font-semibold tracking-tight text-paper">
              <span className="block text-[clamp(3rem,7vw,4.5rem)] leading-[1.02] tracking-[-0.04em]">
                InterviewSim
              </span>
              <span className="mt-3 block text-[clamp(1.875rem,3.8vw,2.5rem)] leading-[1.1] tracking-[-0.03em]">
                Practice. Improve. Get Hired.
              </span>
            </h1>
            <p className="mt-6 max-w-[48ch] text-base leading-relaxed text-body sm:text-lg">
              AI interview simulator for engineers — practice real technical interviews with
              adaptive questions and instant feedback.
            </p>
            <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-5">
              <Link
                to="/setup"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-paper px-6 text-sm font-semibold tracking-tight text-white transition-colors duration-150 hover:bg-paper/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
              >
                Start Your Interview
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path d="M4 10h11M11 5.5 15.5 10 11 14.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
              {continueId !== null ? (
                <Link
                  to={`/interview/${continueId}`}
                  className="inline-flex min-h-11 items-center rounded-lg px-1 text-sm font-medium text-muted underline-offset-4 transition-colors duration-150 hover:text-paper hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
                >
                  Continue your last interview
                </Link>
              ) : null}
            </div>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-xl border border-line bg-surface">
              <div className="relative h-[360px] w-full sm:h-[400px] lg:h-[420px]">
                {portraitFailed ? (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-5 bg-subtle px-8 text-center">
                    <LogoMark size={64} />
                    <p className="text-sm text-muted">Your interviewer will appear here.</p>
                  </div>
                ) : (
                  <img
                    src="/avatars/interviewer-photo.jpg"
                    alt="Virtual interviewer"
                    className="h-full w-full object-cover object-top"
                    onError={() => setPortraitFailed(true)}
                  />
                )}
                <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-medium text-body">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-accent" />
                  AI Interviewer
                </span>
              </div>
            </div>
            <div className="absolute bottom-4 left-4 right-4 rounded-xl border border-line bg-surface p-4 sm:-left-6 sm:right-auto sm:max-w-[320px]">
              <div className="flex items-center gap-3">
                <Waveform active bars={7} />
                <p className="text-sm leading-snug text-paper">
                  Let&apos;s get you ready for your next interview!
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Highlights" className="border-y border-line bg-subtle">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-6 px-6 py-8 md:grid-cols-4 md:gap-5 lg:gap-8">
          {highlights.map((item) => (
            <div key={item.label} className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
                {item.icon}
              </span>
              <div>
                <p className="text-sm font-semibold leading-snug tracking-tight text-paper">
                  {item.label}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section
        id="features"
        aria-labelledby="features-heading"
        className="mx-auto w-full max-w-6xl scroll-mt-24 px-6 pt-24"
      >
        <h2
          id="features-heading"
          className="text-2xl font-semibold tracking-tight text-paper sm:text-3xl"
        >
          Features
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {features.map((feature) => (
            <Card key={feature.title} className="p-6">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/10 text-accent"
              >
                {feature.icon}
              </span>
              <h3 className="mt-4 text-base font-semibold tracking-tight text-paper">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-body">{feature.text}</p>
            </Card>
          ))}
        </div>
      </section>

      <section
        id="how-it-works"
        aria-labelledby="how-heading"
        className="mx-auto w-full max-w-6xl scroll-mt-24 px-6 pt-24"
      >
        <div className="grid gap-10 rounded-xl border border-line bg-surface p-6 sm:p-8 md:grid-cols-[2fr_1fr] md:gap-10 lg:gap-12">
          <div>
            <h2
              id="how-heading"
              className="text-2xl font-semibold tracking-tight text-paper sm:text-3xl"
            >
              How it works
            </h2>
            <ol className="mt-8 grid gap-8 sm:grid-cols-3">
              {steps.map((step, index) => (
                <li key={step.title}>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10 text-sm font-semibold text-accent">
                    {index + 1}
                  </span>
                  <h3 className="mt-3 text-base font-semibold tracking-tight text-paper">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-body">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>

          <div
            id="pricing"
            aria-labelledby="pricing-heading"
            className="scroll-mt-24 border-t border-line pt-10 md:border-l md:border-t-0 md:pl-10 md:pt-0 lg:pl-12"
          >
            <h2
              id="pricing-heading"
              className="text-2xl font-semibold tracking-tight text-paper sm:text-3xl"
            >
              Free Tier
            </h2>
            <p className="mt-6 text-5xl font-semibold tracking-tight text-paper">Free</p>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-body">
              No account required to start. Sign in to keep your history.
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}
