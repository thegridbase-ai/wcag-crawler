import type { FullReport } from '../../server/src/services/report.service.js';
import type { CliOptions } from './options.js';

export interface Outcome {
  passed: boolean;
  /** Whether any failure condition was set; without one every completed scan passes. */
  gated: boolean;
  /** Why the run failed, one sentence each; empty when it passed. */
  reasons: string[];
}

type Gates = Pick<CliOptions, 'threshold' | 'failOnCritical' | 'failOnCriteria'>;

/** Applies the exit-code gates (same meaning as the GitHub Action inputs). */
export function evaluateOutcome(report: FullReport, gates: Gates): Outcome {
  const reasons: string[] = [];
  const { score, bySeverity } = report.summary;

  if (score < gates.threshold) {
    reasons.push(`score ${score} is below the threshold of ${gates.threshold}`);
  }
  if (gates.failOnCritical && bySeverity.critical > 0) {
    reasons.push(`${bySeverity.critical} critical issue(s) found`);
  }
  if (gates.failOnCriteria) {
    const failing = failingCriteria(report);
    if (failing.length > 0) {
      const subject = failing.length === 1 ? '1 success criterion fails' : `${failing.length} success criteria fail`;
      reasons.push(`${subject} automated checks (${failing.map(c => c.id).join(', ')})`);
    }
  }

  const gated = gates.threshold > 0 || gates.failOnCritical || gates.failOnCriteria;
  return { passed: reasons.length === 0, gated, reasons };
}

export function failingCriteria(report: FullReport): FullReport['conformance']['criteria'] {
  return report.conformance.criteria.filter(c => c.status === 'fail');
}
