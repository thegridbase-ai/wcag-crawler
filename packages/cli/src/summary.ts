import type { FullReport } from '../../server/src/services/report.service.js';
import { failingCriteria, type Outcome } from './outcome.js';

const MAX_LISTED_CRITERIA = 8;

/** The human-readable result printed to stdout after a scan. */
export function formatSummary(report: FullReport, files: string[], outcome: Outcome): string {
  const { summary, conformance, skippedPages, scan } = report;
  const { counts } = conformance;
  const severity = summary.bySeverity;
  const failing = failingCriteria(report);

  const rows: Array<[string, string]> = [
    ['Site', scan.root_url],
    ['Standard', conformance.target.label],
    ['Pages tested', `${conformance.pagesTested}${skippedPages.length > 0 ? ` (${skippedPages.length} skipped)` : ''}`],
    ['Score', `${summary.score}/100`],
    [
      'Issues',
      `${summary.totalIssuesDeduplicated} after deduplication, ${plural(summary.totalIssuesRaw, 'occurrence')} ` +
        `(critical ${severity.critical}, serious ${severity.serious}, moderate ${severity.moderate}, minor ${severity.minor})`,
    ],
    [
      'Criteria',
      `fail ${counts.fail}, needs review ${counts.review}, manual ${counts.manual}, ` +
        `no automated failures ${counts.pass}, not applicable ${counts.na}`,
    ],
    ['Verdict', conformance.verdictText],
  ];

  if (failing.length > 0) {
    const listed = failing.slice(0, MAX_LISTED_CRITERIA).map(c => `${c.id} ${c.name}`);
    const more = failing.length - listed.length;
    rows.push(['Failing', listed.join('; ') + (more > 0 ? `; and ${more} more` : '')]);
  }

  const width = Math.max(...rows.map(([key]) => key.length)) + 2;
  const lines = rows.map(([key, value]) => `${key.padEnd(width)}${value}`);

  if (files.length > 0) {
    lines.push('', 'Reports', ...files.map(file => `  ${file}`));
  }

  lines.push('', resultLine(outcome));
  return lines.join('\n');
}

export function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

function resultLine(outcome: Outcome): string {
  if (!outcome.passed) return `Result: failed, ${outcome.reasons.join('; ')}`;
  if (!outcome.gated) return 'Result: done (add --threshold, --fail-on-critical or --fail-on-criteria to fail a build)';
  return 'Result: passed';
}
