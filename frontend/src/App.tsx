import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import { History } from './pages/History'
import { Home } from './pages/Home'
import { InterviewReport } from './pages/InterviewReport'
import { InterviewSetup } from './pages/InterviewSetup'
import { LiveInterview } from './pages/LiveInterview'
import { Login } from './pages/Login'
import { useAuthStore } from './stores/authStore'

const headerLinkClass =
  'inline-flex min-h-11 items-center whitespace-nowrap rounded-md px-2 text-sm font-semibold text-muted transition-colors duration-150 hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink sm:px-3'

const headerPrimaryClass =
  'inline-flex min-h-11 items-center whitespace-nowrap rounded-md bg-amber px-3 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-[#eeb45c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink'

function Shell() {
  const location = useLocation()
  const user = useAuthStore((state) => state.user)
  const signOut = useAuthStore((state) => state.signOut)
  const onHistory = location.pathname === '/history'

  return (
    <div className="flex min-h-screen flex-col bg-ink text-paper">
      <header className="border-b border-line">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-4 sm:px-6">
          <Link
            to="/"
            className="shrink-0 text-sm font-semibold tracking-tight text-paper transition-colors duration-150 hover:text-amber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
          >
            InterviewSim
          </Link>
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            {!onHistory ? (
              <Link to="/history" className={headerLinkClass}>
                History
              </Link>
            ) : null}
            <Link to="/setup" aria-label="Start interview" className={headerPrimaryClass}>
              Start<span className="hidden sm:inline"> interview</span>
            </Link>
            {user ? (
              <>
                {/* Hidden below sm so History + Start + Log out still fit at 375px. */}
                <span
                  className="hidden min-w-0 max-w-40 truncate text-sm text-muted sm:inline"
                  title={user.name}
                >
                  {user.name}
                </span>
                <button type="button" onClick={signOut} className={headerLinkClass}>
                  Log out
                </button>
              </>
            ) : (
              <Link to="/login" className={headerLinkClass}>
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>

      <div className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/setup" element={<InterviewSetup />} />
          <Route path="/login" element={<Login />} />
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
