import { Link, NavLink } from 'react-router-dom';
import { History } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { GoogleSignInButton } from '../auth/GoogleSignInButton';
import { LogoMark } from './Logo';

export function Header() {
  const { state, role, signOut } = useAuth();

  return (
    <header className="fixed top-4 inset-x-0 z-50 px-4">
      <div className="floating-header mx-auto flex max-w-5xl items-center gap-3 px-3 py-2 sm:gap-5 sm:px-4">
        <Link to="/" className="flex items-center gap-2.5 rounded-full pr-2 transition-opacity hover:opacity-90">
          <LogoMark />
          <span className="font-heading text-lg font-bold tracking-tight text-foreground">
            Access<span className="text-gradient">Pulse</span>
          </span>
        </Link>

        <nav aria-label="Main" className="ml-auto flex items-center gap-1">
          <NavLink
            to="/history"
            className={({ isActive }) => `btn btn-ghost gap-2 px-3 py-1.5 text-sm ${isActive ? 'text-foreground bg-muted' : ''}`}
          >
            <History className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">History</span>
            <span className="sm:hidden">Scans</span>
          </NavLink>
          <a
            href="https://github.com/thegridbase-ai/wcag-crawler"
            className="btn btn-ghost hidden px-3 py-1.5 text-sm md:inline-flex"
          >
            GitHub
          </a>
        </nav>

        {state.authenticated ? (
          <div className="flex items-center gap-2">
            <span className="hidden whitespace-nowrap text-xs text-foreground-muted xl:inline">
              {state.email} · {role === 'admin' ? 'Admin' : 'User'}
            </span>
            <button type="button" onClick={signOut} className="btn btn-secondary px-3 py-1.5 text-xs whitespace-nowrap">
              Sign out
            </button>
          </div>
        ) : (
          <GoogleSignInButton />
        )}
      </div>
    </header>
  );
}
