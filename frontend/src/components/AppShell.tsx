import { NavLink, Link, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { LogoMark } from './LogoMark'
import { useAuthStore } from '../stores/authStore'

interface NavItem {
  to: string
  label: string
  match: string[]
  icon: ReactNode
}

const iconClass = 'h-5 w-5 shrink-0'

const NAV: NavItem[] = [
  {
    to: '/dashboard',
    label: 'Dashboard',
    match: ['/dashboard'],
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={iconClass} aria-hidden="true">
        <rect x="3.5" y="3.5" width="7" height="7" rx="1.6" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="1.6" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="1.6" />
        <rect x="13.5" y="13.5" width="7" height="7" rx="1.6" />
      </svg>
    ),
  },
  {
    to: '/setup',
    label: 'New Interview',
    match: ['/setup', '/interview'],
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={iconClass} aria-hidden="true">
        <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
        <path d="M12 8v8M8 12h8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    to: '/history',
    label: 'My History',
    match: ['/history', '/report'],
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={iconClass} aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5V12l3 2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    to: '/performance',
    label: 'Performance',
    match: ['/performance'],
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={iconClass} aria-hidden="true">
        <path d="M4 19.5h16" strokeLinecap="round" />
        <path d="M7 19.5v-5M12 19.5V8M17 19.5v-8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    to: '/settings',
    label: 'Settings',
    match: ['/settings'],
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={iconClass} aria-hidden="true">
        <circle cx="12" cy="12" r="3.2" />
        <path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2 5.5 5.5" strokeLinecap="round" />
      </svg>
    ),
  },
]

const logoutIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={iconClass} aria-hidden="true">
    <path d="M14 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H14" strokeLinecap="round" />
    <path d="M17.5 8.5 21 12l-3.5 3.5M21 12H10" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const loginIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={iconClass} aria-hidden="true">
    <path d="M10 4.5h7.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H10" strokeLinecap="round" />
    <path d="M6.5 8.5 3 12l3.5 3.5M3 12h11" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

function isActive(item: NavItem, pathname: string): boolean {
  return item.match.some((path) => pathname === path || pathname.startsWith(`${path}/`))
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useLocation().pathname
  const user = useAuthStore((state) => state.user)
  const signOut = useAuthStore((state) => state.signOut)

  const navLinks = (compact: boolean) =>
    NAV.map((item) => {
      const active = isActive(item, pathname)
      return (
        <NavLink
          key={item.to}
          to={item.to}
          aria-label={compact ? item.label : undefined}
          title={compact ? item.label : undefined}
          aria-current={active ? 'page' : undefined}
          className={`relative flex min-h-11 items-center gap-3 rounded-lg text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas ${
            compact ? 'w-11 justify-center' : 'px-3'
          } ${
            active
              ? 'bg-accent/10 text-accent'
              : 'text-muted hover:bg-subtle hover:text-paper'
          }`}
        >
          {item.icon}
          {compact ? null : <span className="truncate">{item.label}</span>}
        </NavLink>
      )
    })

  return (
    <div className="min-h-screen bg-canvas text-paper">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line bg-surface px-3 py-5 lg:flex print:hidden">
        <Link
          to="/"
          className="mb-6 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-base font-semibold tracking-tight text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
        >
          <LogoMark size={28} />
          InterviewSim
        </Link>
        <nav aria-label="Main" className="flex flex-col gap-1">
          {navLinks(false)}
        </nav>
        <div className="mt-auto border-t border-line pt-3">
          {user ? (
            <div className="px-2">
              <div className="flex items-center gap-3 py-2">
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-subtle text-xs font-semibold text-paper"
                >
                  {user.name.charAt(0).toUpperCase()}
                </span>
                <p className="min-w-0 flex-1 truncate text-sm font-medium text-paper" title={user.name}>
                  {user.name}
                </p>
              </div>
              <button
                type="button"
                onClick={signOut}
                className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-sm font-medium text-muted transition-colors duration-150 hover:bg-subtle hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
              >
                {logoutIcon}
                Logout
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted transition-colors duration-150 hover:bg-subtle hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
            >
              {loginIcon}
              Sign In
            </Link>
          )}
        </div>
      </aside>

      <div className="fixed inset-x-0 top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-surface px-3 lg:hidden print:hidden">
        <Link
          to="/"
          aria-label="InterviewSim home"
          className="flex h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
        >
          <LogoMark size={28} />
          <span className="hidden sm:inline">InterviewSim</span>
        </Link>
        <nav aria-label="Main (compact)" className="flex flex-1 items-center justify-center gap-1 overflow-x-auto">
          {navLinks(true)}
        </nav>
        {user ? (
          <button
            type="button"
            onClick={signOut}
            aria-label="Logout"
            title="Logout"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:bg-subtle hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
          >
            {logoutIcon}
          </button>
        ) : (
          <Link
            to="/login"
            aria-label="Sign In"
            title="Sign In"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:bg-subtle hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
          >
            {loginIcon}
          </Link>
        )}
      </div>

      <div className="px-4 pb-16 pt-24 sm:px-6 lg:pl-[17rem] lg:pr-8 lg:pt-8 print:p-0">
        <div className="mx-auto w-full max-w-6xl">{children}</div>
        <footer className="mx-auto mt-16 w-full max-w-6xl border-t border-line py-6 text-xs text-muted print:hidden">
          Text-mode practice interviews. Practice feedback, not a hiring decision.
        </footer>
      </div>
    </div>
  )
}
