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
    ['Score', `${summary.score} out of 100`],
    [
      'Problems',
      `${plural(summary.totalIssuesDeduplicated, 'place')} to fix ` +
        `(critical ${severity.critical}, serious ${severity.serious}, moderate ${severity.moderate}, minor ${severity.minor})`,
    ],
    [
      'WCAG rules',
      `${counts.fail} not met, ${counts.review} need a closer look, ${counts.manual} to check by hand, ` +
        `${counts.pass} with no problems found, ${counts.na} do not apply`,
    ],
  ];

  if (failing.length > 0) {
    const listed = failing.slice(0, MAX_LISTED_CRITERIA).map(c => `${c.id} ${c.name}`);
    const more = failing.length - listed.length;
    rows.push(['Not met', listed.join('; ') + (more > 0 ? `; and ${more} more` : '')]);
  }
  if (conformance.verdict === 'not-tested') rows.push(['Note', conformance.verdictText]);
  if (conformance.pagesFailed) rows.push(['Note', `${plural(conformance.pagesFailed, 'page')} could not be tested, so this result is incomplete.`]);

  const width = Math.max(...rows.map(([key]) => key.length)) + 2;
  const lines = rows.map(([key, value]) => `${key.padEnd(width)}${value}`);

  if (files.length > 0) {
    lines.push('', 'Reports', ...files.map(file => `  ${file}`));
    const page = files.find(file => file.endsWith('report.html'));
    if (page) lines.push('', `Open ${page} in your browser to see each problem and how to fix it.`);
  }

  lines.push('', resultLine(outcome));
  return lines.join('\n');
}

export function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

function resultLine(outcome: Outcome): string {
  if (!outcome.passed) return `Result: failed, ${outcome.reasons.join('; ')}`;
  if (!outcome.gated) return 'Result: done';
  return 'Result: passed';
}
