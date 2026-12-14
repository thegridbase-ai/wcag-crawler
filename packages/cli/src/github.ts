import { appendFile } from 'node:fs/promises';
import type { FullReport } from '../../server/src/services/report.service.js';
import { failingCriteria, type Outcome } from './outcome.js';
import { plural } from './summary.js';

/** Environment variables; the CLI reads GITHUB_ACTIONS, GITHUB_OUTPUT and GITHUB_STEP_SUMMARY. */
export type GitHubEnv = Record<string, string | undefined>;

/**
 * Inside GitHub Actions: sets step outputs (same names as the Action), writes
 * the job summary and returns workflow-command lines for stdout. Elsewhere it
 * does nothing and returns no lines.
 */
export async function publishToGitHub(
  report: FullReport,
  outcome: Outcome,
  reportDir: string,
  env: GitHubEnv,
): Promise<string[]> {
  if (env.GITHUB_ACTIONS !== 'true') return [];
  if (env.GITHUB_OUTPUT) await appendFile(env.GITHUB_OUTPUT, formatOutputs(report, reportDir));
  if (env.GITHUB_STEP_SUMMARY) await appendFile(env.GITHUB_STEP_SUMMARY, formatJobSummary(report, outcome));
  return formatAnnotations(report, outcome);
}

export function formatOutputs(report: FullReport, reportDir: string): string {
  const { summary, conformance } = report;
  const outputs: Record<string, string | number> = {
    score: summary.score,
    'total-issues': summary.totalIssuesDeduplicated,
    'critical-count': summary.bySeverity.critical,
    'serious-count': summary.bySeverity.serious,
    'moderate-count': summary.bySeverity.moderate,
    'minor-count': summary.bySeverity.minor,
    'failing-criteria': failingCriteria(report).map(c => c.id).join(','),
    'manual-criteria': conformance.counts.manual + conformance.counts.review,
    'report-dir': reportDir,
  };
  return Object.entries(outputs).map(([name, value]) => `${name}=${value}\n`).join('');
}

export function formatAnnotations(report: FullReport, outcome: Outcome): string[] {
  const lines = failingCriteria(report).map(c => {
    const rules = c.failures.map(f => f.ruleId).join(', ');
    return `::warning title=WCAG ${c.id} ${escapeProperty(c.name)}::${escapeData(`Fails automated checks: ${rules}`)}`;
  });
  for (const reason of outcome.reasons) {
    lines.push(`::error title=AccessPulse::${escapeData(`Accessibility check failed: ${reason}`)}`);
  }
  return lines;
}

export function formatJobSummary(report: FullReport, outcome: Outcome): string {
  const { summary, conformance, scan } = report;
  const severity = summary.bySeverity;
  const rules = summary.ruleCountBySeverity;
  const failing = failingCriteria(report);
  const result = !outcome.passed
    ? `**Failed:** ${outcome.reasons.join('; ')}.`
    : outcome.gated
      ? '**Passed** every failure condition that was set.'
      : 'No failure condition was set (`threshold`, `fail-on-critical`, `fail-on-criteria`), so the step passes.';

  const sections = [
    `## AccessPulse: ${conformance.target.label}`,
    [
      '| | |',
      '|---|---|',
      `| Site | \`${scan.root_url}\` |`,
      `| Pages tested | ${conformance.pagesTested} |`,
      `| Score | **${summary.score}/100** |`,
      `| Issues | ${summary.totalIssuesDeduplicated} after deduplication, ${plural(summary.totalIssuesRaw, 'occurrence')} |`,
    ].join('\n'),
    [
      '| Severity | Occurrences | Rules |',
      '|---|---:|---:|',
      `| Critical | ${severity.critical} | ${rules.critical} |`,
      `| Serious | ${severity.serious} | ${rules.serious} |`,
      `| Moderate | ${severity.moderate} | ${rules.moderate} |`,
      `| Minor | ${severity.minor} | ${rules.minor} |`,
    ].join('\n'),
    `**Verdict:** ${conformance.verdictText}`,
  ];

  if (failing.length > 0) {
    sections.push([
      '### Failing success criteria',
      '',
      '| Criterion | Rules | Pages |',
      '|---|---|---:|',
      ...failing.map(c => {
        const pages = Math.max(0, ...c.failures.map(f => f.pages));
        return `| ${c.id} ${escapeCell(c.name)} | ${c.failures.map(f => `\`${f.ruleId}\``).join(', ')} | ${pages} |`;
      }),
    ].join('\n'));
  }

  sections.push(
    `${conformance.counts.manual + conformance.counts.review} criteria still need a person to test them; automated checks cannot prove conformance.`,
    result,
  );
  return `${sections.join('\n\n')}\n`;
}

// Workflow command escaping, as in @actions/core.
function escapeData(value: string): string {
  return value.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
}

function escapeProperty(value: string): string {
  return escapeData(value).replace(/:/g, '%3A').replace(/,/g, '%2C');
}

function escapeCell(value: string): string {
  return value.replace(/\|/g, '\\|');
}
