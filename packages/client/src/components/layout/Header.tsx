import { Link, NavLink } from 'react-router-dom';
import { History, Github } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { GoogleSignInButton } from '../auth/GoogleSignInButton';
import { SOURCE_URL } from '../../lib/constants';
import { LogoMark } from './Logo';
import { useServerWarmup } from '../../hooks/useServerWarmup';

const STATUS = {
  ready: { dot: 'bg-dot-ok', label: 'Scanner ready' },
  waking: { dot: 'bg-dot-warn', label: 'Scanner waking' },
  down: { dot: 'bg-dot-error', label: 'Scanner offline' },
  checking: { dot: 'bg-dot-off', label: 'Checking scanner' },
} as const;

export function Header() {
  const { state, role, signOut } = useAuth();
  const warmup = useServerWarmup();
  const status = STATUS[warmup.status];

  return (
    <header className="app-bar">
      <Link to="/" className="flex items-center gap-2.5 rounded-full pr-1">
        <LogoMark className="h-8 w-8" />
        <span className="wordmark">AccessPulse</span>
      </Link>

      <span className="status hidden md:inline-flex" role="status">
        <span className={`dot ${status.dot}`} aria-hidden="true" />
        {status.label}
      </span>

      <nav aria-label="Main" className="ml-auto flex items-center gap-1">
        <NavLink to="/" end className={({ isActive }) => `nav-pill ${isActive ? 'is-current' : ''}`}>
          Scan
        </NavLink>
        <NavLink to="/history" className={({ isActive }) => `nav-pill ${isActive ? 'is-current' : ''}`}>
          <History className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
          History
        </NavLink>
        <NavLink to="/pricing" className={({ isActive }) => `nav-pill ${isActive ? 'is-current' : ''}`}>
          Pricing
        </NavLink>
      </nav>

      {SOURCE_URL && (
        <a href={SOURCE_URL} className="btn-icon" aria-label="AccessPulse on GitHub">
          <Github className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
        </a>
      )}

      {state.authenticated ? (
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-[13px] font-bold text-on-accent"
            title={`${state.email} · ${role === 'admin' ? 'Admin' : 'User'}`}
          >
            <span aria-hidden="true">{(state.email || '?').slice(0, 2).toUpperCase()}</span>
            <span className="sr-only">Signed in as {state.email}</span>
          </span>
          <button type="button" onClick={signOut} className="btn btn-line btn-sm">
            Sign out
          </button>
        </div>
      ) : (
        <GoogleSignInButton />
      )}
    </header>
  );
}
