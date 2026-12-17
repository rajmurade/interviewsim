import { BrowserRouter, Outlet, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { MarketingHeader } from './components/MarketingHeader'
import { Dashboard } from './pages/Dashboard'
import { History } from './pages/History'
import { Home } from './pages/Home'
import { InterviewReport } from './pages/InterviewReport'
import { InterviewSetup } from './pages/InterviewSetup'
import { LiveInterview } from './pages/LiveInterview'
import { Login } from './pages/Login'
import { Performance } from './pages/Performance'
import { Settings } from './pages/Settings'

function MarketingLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-paper">
      <MarketingHeader />
      <div className="flex-1">
        <Outlet />
      </div>
      <footer className="border-t border-line bg-subtle">
        <div className="mx-auto w-full max-w-6xl px-6 py-5 text-center text-xs text-muted">
          Text-mode practice interviews. Practice feedback, not a hiring decision.
        </div>
      </footer>
    </div>
  )
}

function AppLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MarketingLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
        </Route>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/setup" element={<InterviewSetup />} />
          <Route path="/history" element={<History />} />
          <Route path="/performance" element={<Performance />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/report/:sessionId" element={<InterviewReport />} />
        </Route>
        <Route path="/interview/:sessionId" element={<LiveInterview />} />
        <Route element={<MarketingLayout />}>
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
