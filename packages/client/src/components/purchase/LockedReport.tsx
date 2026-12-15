import { ArrowRight, Download, Keyboard, Lock, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SEVERITY_COLORS } from '../../lib/constants';
import { REPORT_PACKS } from '../../lib/view-as';
import type { ReportPreviewAccess } from '../../types';

const UNLOCKS = [
  { icon: MapPin, text: 'The exact element, its HTML and how to fix it, for every finding' },
  { icon: Keyboard, text: 'Keyboard order, reading order and 320 px reflow for each page' },
  { icon: Download, text: 'Downloads: issue report, draft VPAT, fix list and raw data' },
];

export function FullReportLink({ scanId, label = 'Get the full report' }: { scanId: string; label?: string }) {
  return (
    <Link to={`/pricing?scan=${scanId}`} className="btn btn-accent">
      {label}
      <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
    </Link>
  );
}

export function LockedReportCard({ access, scanId }: { access: ReportPreviewAccess; scanId: string }) {
  const { lockedIssues, shownIssues } = access;
  const noun = lockedIssues === 1 ? 'finding is' : 'findings are';

  return (
    <section aria-labelledby="locked-heading" className="tile-feature tile-inverse flex flex-wrap items-center gap-x-10 gap-y-6">
      <div className="min-w-0 flex-[1_1_320px]">
        <p className="caps kicker flex items-center gap-2">
          <Lock className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />Full report
        </p>
        <h2 id="locked-heading" className="mt-3 text-large-heading">
          {lockedIssues > 0 ? `${lockedIssues} more ${noun} in the full report` : 'Take this report with you'}
        </h2>
        <p className="mt-2 max-w-[52ch] text-secondary text-foreground-muted">
          {lockedIssues > 0
            ? `You can see every count and ${shownIssues} findings in full. The rest show you where to look and what to change.`
            : 'You can see every finding here. The full report adds the page-by-page checks and the downloads.'}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <FullReportLink scanId={scanId} />
          <span className="text-secondary text-foreground-muted">From ${REPORT_PACKS[0].price}, paid once</span>
        </div>
      </div>
      <ul className="flex min-w-0 flex-[1_1_320px] flex-col gap-2">
        {UNLOCKS.map(item => (
          <li key={item.text} className="row items-center">
            <span className="icon-disc"><item.icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" /></span>
            <span className="min-w-0 text-[13.5px] font-semibold">{item.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function LockedFindings({ access }: { access: ReportPreviewAccess }) {
  return (
    <section aria-labelledby="all-findings-heading" className="tile">
      <h2 id="all-findings-heading" className="text-section-heading">Everything the scan found</h2>
      <p className="mb-4 text-secondary text-foreground-muted">
        Each problem and how often it appears. Where it is and how to fix it are in the full report.
      </p>
      <ul className="flex flex-col gap-2">
        {access.findings.map(finding => (
          <li key={finding.ruleId} className="row-compact flex-wrap">
            <span className={`dot ${SEVERITY_COLORS[finding.impact].dot}`} aria-hidden="true" />
            <span className="min-w-0 flex-[1_1_240px]">
              <span className="block text-[13.5px] font-semibold">{finding.description}</span>
              <span className="block text-meta text-foreground-muted">
                {finding.impact.charAt(0).toUpperCase() + finding.impact.slice(1)} · <span className="font-code">{finding.ruleId}</span>
              </span>
            </span>
            <span className="tag tone-neutral">{finding.instances} {finding.instances === 1 ? 'finding' : 'findings'}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
