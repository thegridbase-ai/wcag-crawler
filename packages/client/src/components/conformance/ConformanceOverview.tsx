import { ShieldAlert, ShieldCheck, ShieldQuestion } from 'lucide-react';
import { STATUS_META } from '../../lib/constants';
import type { ConformanceReport, CriterionStatus } from '../../types';

const ORDER: CriterionStatus[] = ['fail', 'review', 'pass', 'manual', 'na'];
const RING: Record<CriterionStatus, string> = {
  fail: '#ff6b6b', review: '#f5c84b', pass: '#3ddc97', manual: '#8f9dff', na: '#8792a6',
};

const CHECK_LABELS: Record<string, string> = {
  axe: 'axe-core',
  keyboard: 'Keyboard walk',
  reflow: 'Reflow 320 px',
  'text-spacing': 'Text spacing',
  autocomplete: 'Autocomplete',
  'field-contrast': 'Field contrast',
  inventory: 'Inventory',
  'reading-order': 'Reading order (simulated)',
  site: 'Cross-page',
};

function Ring({ counts, total }: { counts: Record<CriterionStatus, number>; total: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <svg viewBox="0 0 140 140" className="h-36 w-36 -rotate-90" aria-hidden="true">
      <circle cx="70" cy="70" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="14" />
      {ORDER.map(status => {
        const len = total ? (counts[status] / total) * c : 0;
        const el = (
          <circle
            key={status}
            cx="70" cy="70" r={r} fill="none"
            stroke={RING[status]} strokeWidth="14"
            strokeDasharray={`${Math.max(0, len - 2)} ${c}`}
            strokeDashoffset={-offset}
            strokeLinecap="butt"
          />
        );
        offset += len;
        return el;
      })}
    </svg>
  );
}

export function ConformanceOverview({ conformance }: { conformance: ConformanceReport }) {
  const total = conformance.criteria.length;
  const Icon = conformance.verdict === 'fails' ? ShieldAlert : conformance.verdict === 'no-automated-failures' ? ShieldCheck : ShieldQuestion;
  const tone = conformance.verdict === 'fails' ? 'text-status-fail' : conformance.verdict === 'no-automated-failures' ? 'text-status-pass' : 'text-foreground-muted';
  const tested = conformance.counts.fail + conformance.counts.review + conformance.counts.pass;

  return (
    <section aria-labelledby="overview-heading" className="relative overflow-hidden rounded-3xl border border-border bg-surface/80 p-6 shadow-card sm:p-8">
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent/20 blur-3xl" aria-hidden="true" />
      <div className="relative grid gap-8 lg:grid-cols-[auto_1fr] lg:items-center">
        <div className="relative mx-auto h-36 w-36">
          <Ring counts={conformance.counts} total={total} />
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-heading text-3xl font-extrabold">{total}</span>
            <span className="text-xs text-foreground-muted">criteria</span>
          </div>
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 font-code text-xs">{conformance.target.label}</span>
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 font-code text-xs">{conformance.pagesTested} pages tested</span>
          </div>
          <h2 id="overview-heading" className={`mt-4 flex items-start gap-3 text-2xl font-bold sm:text-[1.7rem] ${tone}`}>
            <Icon className="mt-1 h-7 w-7 flex-shrink-0" aria-hidden="true" />
            <span className="text-foreground">{conformance.verdictText}</span>
          </h2>
          <p className="mt-2 text-sm text-foreground-muted">
            Automated evidence covers {tested} of {total} criteria. The rest need a person, and each one comes with a test recipe below.
          </p>
          <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {ORDER.map(status => (
              <div key={status} className="rounded-2xl border border-white/10 bg-background/40 px-3 py-2.5">
                <dt className={`text-xs font-medium ${STATUS_META[status].text}`}>{STATUS_META[status].label}</dt>
                <dd className="font-heading text-2xl font-bold">{conformance.counts[status]}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Checks that ran">
            {Object.entries(conformance.checksRun).map(([id, pages]) => (
              <span key={id} className="rounded-full bg-muted px-2.5 py-1 text-xs text-foreground-muted">
                {CHECK_LABELS[id] ?? id} · {pages}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
