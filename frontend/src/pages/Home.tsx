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
    label: '3D Virtual Interviewer',
    text: 'Asks each interview question.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5" aria-hidden="true">
        <rect x="3.5" y="5" width="17" height="12" rx="3" />
        <path d="M9 21h6M12 17v4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    label: 'Adaptive Questions',
    text: 'Moves with your answers.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5" aria-hidden="true">
        <path d="M5 19V9M12 19V5M19 19v-6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    label: 'Detailed Analytics',
    text: 'Scores on every answer.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5" aria-hidden="true">
        <path d="M4 19.5h16" strokeLinecap="round" />
        <path d="m6 15 4-4 3 2.5 5-5.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: 'Voice Interaction',
    text: 'Speak or type your reply.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5" aria-hidden="true">
        <rect x="9" y="3.5" width="6" height="11" rx="3" />
        <path d="M6 11.5a6 6 0 0 0 12 0M12 17.5v3" strokeLinecap="round" />
      </svg>
    ),
  },
]

const features = [
  {
    title: 'Adaptive interviewing',
    text: 'Questions and difficulty follow how you answer.',
  },
  {
    title: 'Rubric scoring across six dimensions',
    text: 'Every answer is checked against the same rubric.',
  },
  {
    title: 'Per-topic report',
    text: 'See strong topics and what to revise next.',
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
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 right-[-10%] h-[520px] w-[620px] rounded-full bg-amber/20 blur-[140px]"
        />
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-6 pb-14 pt-16 lg:grid-cols-[55fr_45fr] lg:gap-16 lg:pb-20 lg:pt-24">
          <div>
            <h1 className="text-5xl font-semibold leading-[1.02] tracking-tight text-paper sm:text-6xl lg:text-7xl">
              Interview<span className="text-amber">Sim</span>
              <span className="mt-3 block text-3xl leading-[1.1] text-paper sm:text-4xl lg:text-[40px]">
                Practice. Improve. Get Hired.
              </span>
            </h1>
            <p className="mt-6 max-w-[46ch] text-base leading-relaxed text-muted sm:text-lg">
              An AI-powered interview simulator with a 3D virtual interviewer, adaptive
              questions, and detailed performance feedback.
            </p>
            <div className="mt-8 flex flex-col items-start gap-3">
              <Link
                to="/setup"
                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-amber px-6 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-amber-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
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
                  className="inline-flex min-h-11 items-center rounded-md px-1 text-sm font-medium text-muted underline-offset-4 transition-colors duration-150 hover:text-paper hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
                >
                  Continue your last interview
                </Link>
              ) : null}
            </div>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-2xl border border-line bg-panel shadow-[0_0_90px_-24px_rgba(59,130,246,0.55)]">
              <div className="h-[360px] w-full sm:h-[460px] lg:h-[520px]">
                {portraitFailed ? (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-5 bg-panel-strong px-8 text-center">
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
              </div>
            </div>
            <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-line bg-panel-strong/85 p-4 shadow-lg backdrop-blur sm:-left-6 sm:right-auto sm:max-w-[320px]">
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

      <section aria-label="Highlights" className="border-y border-line bg-panel-strong/40">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-6 px-6 py-8 lg:grid-cols-4">
          {highlights.map((item) => (
            <div key={item.label} className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber/10 text-amber">
                {item.icon}
              </span>
              <div>
                <p className="text-[15px] font-semibold leading-tight text-paper">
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
              <h3 className="text-base font-semibold tracking-tight text-paper">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{feature.text}</p>
            </Card>
          ))}
        </div>
      </section>

      <section
        id="how-it-works"
        aria-labelledby="how-heading"
        className="mx-auto w-full max-w-6xl scroll-mt-24 px-6 pt-24"
      >
        <h2
          id="how-heading"
          className="text-2xl font-semibold tracking-tight text-paper sm:text-3xl"
        >
          How it works
        </h2>
        <ol className="mt-8 grid gap-8 sm:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title}>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-amber/40 bg-amber/10 text-sm font-semibold text-amber">
                {index + 1}
              </span>
              <h3 className="mt-3 text-base font-semibold tracking-tight text-paper">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section
        id="pricing"
        aria-labelledby="pricing-heading"
        className="mx-auto w-full max-w-6xl scroll-mt-24 px-6 pt-24"
      >
        <h2
          id="pricing-heading"
          className="text-2xl font-semibold tracking-tight text-paper sm:text-3xl"
        >
          Pricing
        </h2>
        <Card glow className="mt-8 p-8 sm:flex sm:items-center sm:justify-between sm:gap-10">
          <p className="text-4xl font-semibold tracking-tight text-paper">Free</p>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted sm:mt-0">
            No account required to start. Sign in to keep your history.
          </p>
        </Card>
      </section>
    </main>
  )
}
