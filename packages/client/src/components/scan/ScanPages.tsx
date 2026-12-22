import { AlertCircle, CheckCircle2, Clock, Loader2, XCircle } from 'lucide-react';
import { orderPages, pathOf, type ScanProgress, type ScanStatus } from '../../lib/scan-progress';
import { groupSkipReasons } from '../../lib/skip-reason';
import type { PageSummary } from '../../types';

interface ScanPagesProps {
  pages: PageSummary[];
  progress: ScanProgress;
  status: ScanStatus | null;
}

function PageState({ page }: { page: PageSummary }) {
  if (page.status === 'scanning') return <span className="tag bg-ink text-tile">Checking</span>;
  if (page.status === 'error') return <span className="tag tone-urgent">Could not open</span>;
  if (page.status === 'pending') return <span className="text-meta text-foreground-muted">Waiting</span>;
  return page.issueCount > 0
    ? <span className="tag tone-urgent">{page.issueCount} {page.issueCount === 1 ? 'problem' : 'problems'}</span>
    : <span className="tag tone-success">No problems</span>;
}

function PageIcon({ page }: { page: PageSummary }) {
  const size = 'h-4 w-4 flex-shrink-0';
  if (page.status === 'scanning') return <Loader2 className={`${size} spin`} aria-hidden="true" />;
  if (page.status === 'error') return <XCircle className={`${size} text-critical`} aria-hidden="true" />;
  if (page.status === 'pending') return <Clock className={`${size} text-foreground-muted`} aria-hidden="true" />;
  return page.issueCount > 0
    ? <AlertCircle className={`${size} text-serious`} aria-hidden="true" />
    : <CheckCircle2 className={`${size} text-success`} aria-hidden="true" />;
}

export function ScanPages({ pages, progress, status }: ScanPagesProps) {
  const ordered = orderPages(pages, status);
  const skipped = groupSkipReasons(pages);
  const skippedCount = pages.length - ordered.length;

  return (
    <div className="tiles items-start">
      <div className="tile flex flex-[2_1_420px] flex-col">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="scan-pages-heading" className="text-display-label">Pages to check</h2>
          <span className="text-foreground-muted">{progress.testable}</span>
        </div>
        {ordered.length === 0 ? (
          <p className="inset text-foreground-muted">Pages show up here as the scanner finds them.</p>
        ) : (
          <div className="max-h-[420px] overflow-y-auto pr-1" role="region" aria-labelledby="scan-pages-heading" tabIndex={0}>
            <ul className="flex flex-col gap-1.5">
              {ordered.map(page => (
                <li key={page.url} className={`row-compact ${page.status === 'scanning' ? 'bg-tone-positive' : ''}`}>
                  <PageIcon page={page} />
                  <div className="min-w-0 flex-1">
                    <p className="row-title truncate">{page.title || pathOf(page.url)}</p>
                    <p className={`truncate text-meta ${page.status === 'scanning' ? '' : 'text-foreground-muted'}`}>{pathOf(page.url)}</p>
                  </div>
                  <PageState page={page} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="flex flex-[1_1_300px] flex-col gap-4">
        <section className="tile" aria-labelledby="scan-issues-heading">
          <h2 id="scan-issues-heading" className="text-display-label">Problems found so far</h2>
          {progress.done === 0 ? (
            <p className="mt-2 text-foreground-muted">
              {status === 'scanning' ? 'The first page is being checked.' : 'The count starts with the checks, after the pages are found.'}
            </p>
          ) : (
            <>
              <p className="stat-num mt-2 tabular-nums">{progress.issues}</p>
              <p className="mt-1 text-foreground-muted">
                On {progress.done} checked {progress.done === 1 ? 'page' : 'pages'}. The report merges the ones that repeat.
              </p>
            </>
          )}
        </section>

        {skippedCount > 0 && (
          <section className="tile" aria-labelledby="scan-skipped-heading">
            <h2 id="scan-skipped-heading" className="text-display-label">
              {skippedCount} {skippedCount === 1 ? 'page' : 'pages'} left out
            </h2>
            <ul className="divided mt-2">
              {skipped.map(({ label, count }) => (
                <li key={label} className="flex items-baseline justify-between gap-4 py-2">
                  <span className="text-foreground-muted">{label}</span>
                  <span className="font-semibold tabular-nums">{count}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="px-2 text-foreground-muted">
          You can leave this page. The scan keeps running, and you can come back to it from History.
        </p>
      </div>
    </div>
  );
}
