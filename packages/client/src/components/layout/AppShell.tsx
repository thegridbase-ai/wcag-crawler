import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { PreviewBar } from '../purchase/PreviewBar';
import { Header } from './Header';
import { SOURCE_URL } from '../../lib/constants';
import { LogoMark } from './Logo';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="min-h-screen bg-canvas">
      <a
        href="#main-content"
        className="sr-only-focusable fixed left-4 top-4 z-[60] rounded-full bg-ink px-4 py-2 font-semibold text-tile"
      >
        Skip to main content
      </a>
      <div className="mx-auto max-w-[1440px] px-4 sm:px-5">
        <div className="z-50 bg-canvas pb-4 pt-4 sm:sticky sm:top-0">
          <Header />
        </div>
        <PreviewBar />
        <main id="main-content" tabIndex={-1} className="pb-10">
          {children}
        </main>
        <footer className="flex flex-col gap-4 border-t border-hairline py-8 text-meta text-foreground-muted sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <LogoMark className="h-6 w-6" />
            <p className="min-w-0">
              <span className="font-semibold text-ink">AccessPulse</span> by TheGridBase. Automated testing finds
              failures; it cannot prove conformance.
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
            <Link to="/history" className="text-link hover:text-ink">Scan history</Link>
            {SOURCE_URL && <a href={`${SOURCE_URL}#github-action`} className="text-link hover:text-ink">GitHub Action</a>}
            <a href="https://www.w3.org/WAI/WCAG22/quickref/" className="text-link hover:text-ink">WCAG quick reference</a>
          </nav>
        </footer>
      </div>
    </div>
  );
}
