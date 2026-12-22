import type { CSSProperties } from 'react';
import { STATUS_META } from '../../lib/constants';
import { pagesMissingDeepChecks } from '../../lib/deep-checks';
import type { ConformanceReport, CriterionStatus } from '../../types';

const ORDER: CriterionStatus[] = ['fail', 'review', 'pass', 'manual', 'na'];

/** Segment colours come from the category palette. */
const SEGMENT: Record<CriterionStatus, string> = {
  fail: 'bg-cat-orange',
  review: 'bg-cat-violet',
  pass: 'bg-cat-green',
  manual: 'bg-cat-blue',
  na: 'bg-cat-grey',
};

const CHECK_LABELS: Record<string, string> = {
  axe: 'Page code (axe-core)',
  keyboard: 'Keyboard',
  reflow: 'Zoom',
  'text-spacing': 'Text spacing',
  autocomplete: 'Form filling',
  'field-contrast': 'Field borders',
  inventory: 'Media and forms',
  'reading-order': 'Reading order',
  site: 'Across pages',
};

function overviewHeading({ verdict, verdictText, counts, target }: ConformanceReport): string {
  if (verdict === 'not-tested') return verdictText;
  if (counts.fail > 0) return `${counts.fail === 1 ? 'rule' : 'rules'} of ${target.label} not met. Start with the problems below.`;
  return `problems found by the scan. ${counts.review + counts.manual} rules still need a person.`;
}

export function ConformanceOverview({
  conformance,
  deepChecksRequested = false,
}: {
  conformance: ConformanceReport;
  deepChecksRequested?: boolean;
}) {
  const total = conformance.criteria.length;
  const deepMissing = deepChecksRequested
    ? pagesMissingDeepChecks(conformance.pagesTested, conformance.checksRun)
    : 0;
  const tested = conformance.counts.fail + conformance.counts.review + conformance.counts.pass;
  const coverage = total ? Math.round((tested / total) * 100) : 0;

  return (
    <section aria-labelledby="overview-heading" className="tiles">
      <div className="tile flex-[2_1_560px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="tag tone-neutral">{conformance.target.label}</span>
          <span className="tag tone-neutral">
            {conformance.pagesTested} {conformance.pagesTested === 1 ? 'page' : 'pages'} tested
          </span>
          {!!conformance.pagesFailed && (
            <span className="tag tone-urgent">
              {conformance.pagesFailed} {conformance.pagesFailed === 1 ? 'page' : 'pages'} could not be tested
            </span>
          )}
        </div>
        <div className="mt-5 flex flex-wrap items-end gap-x-6 gap-y-3">
          <p className="hero-num" aria-hidden="true">{conformance.counts.fail}</p>
          <h2 id="overview-heading" className="min-w-0 flex-[1_1_280px] text-large-heading">
            <span className="sr-only">{conformance.counts.fail} </span>
            {overviewHeading(conformance)}
          </h2>
        </div>

        <div className="mt-6">
          <div className="seg-bar" aria-hidden="true">
            {ORDER.filter(s => conformance.counts[s] > 0).map(status => (
              <span key={status} className={SEGMENT[status]} style={{ flexGrow: conformance.counts[status] }} />
            ))}
          </div>
          <ul className="mt-3 flex flex-wrap gap-2" aria-label="WCAG rules by result">
            {ORDER.filter(status => conformance.counts[status] > 0).map(status => (
              <li key={status} className={`chip ${STATUS_META[status].tone}`}>
                <span className={`dot ${SEGMENT[status]}`} aria-hidden="true" />
                {conformance.counts[status]} {STATUS_META[status].label.toLowerCase()}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="tile tile-accent flex flex-[1_1_320px] flex-col justify-between gap-5">
        <p className="caps">How much the scan could check</p>
        <div className="flex flex-wrap items-center gap-5">
          <div className="progress-ring" style={{ '--deg': `${coverage * 3.6}deg` } as CSSProperties} role="img" aria-label={`${tested} of ${total} rules checked`}>
            <div className="ring-inner">
              <span className="stat-num">{coverage}%</span>
            </div>
          </div>
          <p className="min-w-0 flex-[1_1_140px] text-secondary">
            The scan checked {tested} of {total} rules, fully or in part. The rest need a person. Open a rule to see how to test it.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5" aria-label="Checks that ran">
          {Object.entries(conformance.checksRun).map(([id, pages]) => (
            <span key={id} className="tag bg-soft text-ink">
              {CHECK_LABELS[id] ?? id} · {pages}
            </span>
          ))}
        </div>
        {deepMissing > 0 && (
          <p className="text-secondary">
            The keyboard and zoom tests did not finish on {deepMissing} of {conformance.pagesTested}{' '}
            {conformance.pagesTested === 1 ? 'page' : 'pages'}: too slow or too heavy for this scanner.
            To test every page, run <code className="font-code">npx accesspulse</code> on your machine.
          </p>
        )}
      </div>
    </section>
  );
}
