import { useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { formatElapsed, hostOf, minutesLeft, pathOf, type ScanProgress, type ScanStatus } from '../../lib/scan-progress';
import type { ScanConfig } from '../../types';
import { StopScanButton } from './StopScanButton';

const STEPS: Array<{ status: ScanStatus; label: string }> = [
  { status: 'crawling', label: 'Find pages' },
  { status: 'scanning', label: 'Check pages' },
  { status: 'analyzing', label: 'Build report' },
];

interface ScanStatusTileProps {
  status: ScanStatus | null;
  rootUrl: string | null;
  startedAt: string | null;
  config: ScanConfig | null;
  progress: ScanProgress;
  offline: boolean;
  onStop: () => Promise<void>;
}

const pagesText = (count: number) => `${count} ${count === 1 ? 'page' : 'pages'}`;

export function scanHeading(status: ScanStatus | null, rootUrl: string | null): string {
  switch (status) {
    case 'pending': return 'Waiting in line';
    case 'crawling': return `Finding pages on ${hostOf(rootUrl)}`;
    case 'scanning': return `Checking ${hostOf(rootUrl)}`;
    case 'analyzing': return 'Building your report';
    case 'complete': return 'Scan complete';
    case 'failed': return 'Scan failed';
    default: return 'Starting the scan';
  }
}

function detailText(status: ScanStatus | null, progress: ScanProgress, config: ScanConfig | null): string {
  switch (status) {
    case 'pending': return 'The scanner runs one scan at a time. Yours starts as soon as the current one is done.';
    case 'crawling': {
      const found = `${pagesText(progress.testable)} found so far`;
      if (!config) return `${found}.`;
      return config.maxPages === null
        ? `${found}. There is no page limit on this scan, so a large site can take hours.`
        : `${found}, up to ${config.maxPages}. The checks start after this.`;
    }
    case 'scanning': return `Page ${Math.min(progress.done + 1, progress.testable)} of ${progress.testable}`;
    case 'analyzing': return 'Merging repeated problems and working out the score.';
    case 'complete': return 'Opening the report.';
    default: return 'Connecting to the scanner.';
  }
}

/** The AccessPulse mark with the pulse running through it while work is going on. */
function PulseDisc({ running }: { running: boolean }) {
  const line = 'M6 17h4.5l2.5-6 4 11 3-8 1.6 3H26';
  return (
    <svg viewBox="0 0 32 32" className="h-14 w-14 flex-shrink-0 sm:h-16 sm:w-16" aria-hidden="true" focusable="false">
      <circle cx="16" cy="16" r="16" fill="#121212" />
      <g fill="none" stroke="#C6F35E" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d={line} opacity={running ? 0.3 : 1} />
        {running && <path d={line} pathLength={100} className="pulse-run" />}
      </g>
    </svg>
  );
}

export function ScanStatusTile({ status, rootUrl, startedAt, config, progress, offline, onStop }: ScanStatusTileProps) {
  const [now, setNow] = useState(() => Date.now());
  const [checksBegan, setChecksBegan] = useState<{ at: number; done: number } | null>(null);
  const { done, testable, percentage, currentUrl } = progress;
  const running = !offline && status !== 'complete';

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (status === 'scanning') setChecksBegan(began => began ?? { at: Date.now(), done });
  }, [status, done]);

  const left = useMemo(
    () => (checksBegan ? minutesLeft(Date.now() - checksBegan.at, done - checksBegan.done, testable - done) : null),
    [checksBegan, done, testable],
  );

  const heading = scanHeading(status, rootUrl);
  const stepIndex = status === 'complete' ? STEPS.length : STEPS.findIndex(step => step.status === status);
  const measured = status === 'scanning' || status === 'complete';
  const width = status === 'complete' ? 100 : percentage;

  return (
    <section className="tile-feature tile-accent" aria-labelledby="scan-heading">
      <div className="flex flex-wrap items-start gap-x-5 gap-y-4">
        <PulseDisc running={running} />
        <div className="min-w-0 flex-[1_1_220px]">
          <h1 id="scan-heading" className="text-section-heading wrap-anywhere sm:text-large-heading">{heading}</h1>
          <p className="mt-1 text-[15px] font-medium">
            {offline ? 'Connection lost. Trying again; the scan may still be running.' : detailText(status, progress, config)}
            {!offline && status === 'scanning' && left !== null && `, about ${left} min left`}
          </p>
        </div>
        {status !== 'complete' && <StopScanButton onStop={onStop} />}
      </div>

      <p role="status" className="sr-only">{offline ? 'Connection lost' : heading}</p>

      <div
        className={`scan-bar mt-6 ${measured ? '' : 'is-open-ended'} ${running ? 'is-running' : ''}`}
        role="progressbar"
        aria-label="Scan progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={measured ? width : undefined}
        aria-valuetext={status === 'scanning' ? `${done} of ${testable} pages checked` : heading}
      >
        <span style={measured ? { width: `${width}%` } : undefined} />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <ol className="flex flex-wrap items-center gap-x-4 gap-y-2" aria-label="Scan steps">
          {STEPS.map((step, index) => {
            const isDone = index < stepIndex;
            const isCurrent = index === stepIndex;
            return (
              <li
                key={step.status}
                aria-current={isCurrent ? 'step' : undefined}
                className={`inline-flex items-center gap-2 text-[13.5px] ${isCurrent ? 'rounded-full bg-ink px-3 py-1.5 font-bold text-tile' : 'font-medium'}`}
              >
                {isDone ? <Check className="h-4 w-4" aria-hidden="true" /> : <span aria-hidden="true">{index + 1}</span>}
                {step.label}
                {isDone && <span className="sr-only">, done</span>}
              </li>
            );
          })}
        </ol>
        {startedAt && (
          <p className="text-[13.5px] font-medium tabular-nums">{formatElapsed(now - Date.parse(startedAt))} elapsed</p>
        )}
      </div>

      {status === 'scanning' && currentUrl && (
        <p className="mt-4 truncate rounded-compact bg-soft px-4 py-2.5 text-[13.5px]">
          <span className="font-bold">Now checking</span> {pathOf(currentUrl)}
        </p>
      )}
    </section>
  );
}
