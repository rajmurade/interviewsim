import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import { History } from './pages/History'
import { Home } from './pages/Home'
import { InterviewReport } from './pages/InterviewReport'
import { InterviewSetup } from './pages/InterviewSetup'
import { LiveInterview } from './pages/LiveInterview'

const headerLinkClass =
  'inline-flex min-h-9 items-center rounded-md border border-line px-4 text-sm font-semibold text-paper transition-colors duration-150 hover:border-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink'

function Shell() {
  const location = useLocation()
  const onHome = location.pathname === '/'
  const onHistory = location.pathname === '/history'

  return (
    <div className="flex min-h-screen flex-col bg-ink text-paper">
      <header className="border-b border-line">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <Link
            to="/"
            className="text-sm font-semibold tracking-tight text-paper transition-colors duration-150 hover:text-amber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
          >
            InterviewSim
          </Link>
          <div className="flex items-center gap-3">
            {!onHistory ? (
              <Link to="/history" className={headerLinkClass}>
                History
              </Link>
            ) : null}
            {onHome ? (
              <Link to="/setup" className={headerLinkClass}>
                Start interview
              </Link>
            ) : null}
          </div>
        </div>
      </header>

      <div className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/setup" element={<InterviewSetup />} />
          <Route path="/history" element={<History />} />
          <Route path="/interview/:sessionId" element={<LiveInterview />} />
          <Route path="/report/:sessionId" element={<InterviewReport />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </div>

      <footer className="border-t border-line">
        <div className="mx-auto w-full max-w-6xl px-6 py-6 text-xs text-muted">
          Text-mode practice interviews. Practice feedback, not a hiring decision.
        </div>
      </footer>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  )
}
