import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Header } from './Header';
import { LogoMark } from './Logo';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="relative min-h-screen overflow-x-clip bg-background">
      <a
        href="#main-content"
        className="sr-only-focusable fixed left-4 top-4 z-[60] rounded-full bg-primary px-4 py-2 font-medium text-primary-ink"
      >
        Skip to main content
      </a>
      <div className="aurora" aria-hidden="true" />
      <Header />
      <main id="main-content" tabIndex={-1} className="relative z-10 px-4 pb-16 pt-28 sm:px-6 lg:px-8 focus:outline-none">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
      <footer className="relative z-10 border-t border-border/70 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 text-sm text-foreground-muted sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <LogoMark className="h-7 w-7" />
            <p>
              <span className="font-semibold text-foreground">AccessPulse</span> by TheGridBase. Automated testing finds
              failures; it cannot prove conformance.
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
            <Link to="/history" className="hover:text-foreground">Scan history</Link>
            <a href="https://github.com/thegridbase-ai/wcag-crawler#-github-action" className="hover:text-foreground">GitHub Action</a>
            <a href="https://www.w3.org/WAI/WCAG22/quickref/" className="hover:text-foreground">WCAG quick reference</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
