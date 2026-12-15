import { Link } from 'react-router-dom';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { hostOf } from '../../lib/scan-progress';

interface ScanFailedProps {
  rootUrl: string | null;
  message: string | null;
}

const CANCELLED = 'Scan cancelled by user';

export function ScanFailed({ rootUrl, message }: ScanFailedProps) {
  const stopped = message === CANCELLED;
  return (
    <section className="tile-feature" aria-labelledby="scan-heading">
      <div className="flex flex-wrap items-start gap-x-5 gap-y-4">
        <span className={`inline-flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full ${stopped ? 'tone-neutral' : 'tone-urgent'}`}>
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-[1_1_260px]" role="alert">
          <h1 id="scan-heading" className="text-section-heading wrap-anywhere sm:text-large-heading">
            {stopped ? 'Scan stopped' : `Could not scan ${hostOf(rootUrl)}`}
          </h1>
          <p className="mt-2 max-w-[70ch] wrap-anywhere text-[15px] text-foreground-muted">
            {stopped ? 'You stopped this scan, so there is no report for it.' : message || 'Something went wrong on the scanner.'}
          </p>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link to="/" state={rootUrl ? { url: rootUrl } : undefined} className="btn btn-accent">
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Scan again
        </Link>
        <Link to="/" className="btn btn-line h-[46px]">Try another address</Link>
      </div>
    </section>
  );
}
