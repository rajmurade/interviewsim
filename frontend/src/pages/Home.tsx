import { Link } from 'react-router-dom'

const features = [
  {
    title: 'Adaptive questions',
    text: 'Follow-ups and difficulty move with your last answers, not a fixed script.',
  },
  {
    title: 'Rubric-based evaluation',
    text: 'Each answer is checked against expected concepts and scored on six dimensions.',
  },
  {
    title: 'Per-topic report',
    text: 'A closing report shows strong topics, weak topics and what to practise next.',
  },
]

export function Home() {
  return (
    <main className="mx-auto max-w-6xl px-6 pb-24 pt-20 sm:pt-28">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber">
        Practice interviews
      </p>
      <h1 className="mt-6 max-w-3xl text-4xl font-semibold leading-[1.05] tracking-tight text-paper sm:text-6xl">
        Interview practice that responds to how you answer.
      </h1>
      <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
        A text interview that adapts its questions, scores every answer against a
        rubric, and ends with a per-topic report you can act on.
      </p>
      <div className="mt-10">
        <Link
          to="/setup"
          className="inline-flex min-h-11 items-center justify-center rounded-md bg-amber px-6 text-sm font-semibold tracking-tight text-ink transition-colors duration-150 hover:bg-[#eeb45c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
        >
          Start interview
        </Link>
      </div>

      <ul className="mt-24 grid gap-10 border-t border-line pt-10 sm:grid-cols-3">
        {features.map((feature) => (
          <li key={feature.title}>
            <h2 className="text-sm font-semibold tracking-tight text-paper">
              {feature.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{feature.text}</p>
          </li>
        ))}
      </ul>
    </main>
  )
}
