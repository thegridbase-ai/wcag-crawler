import type { FullReport } from './report.service.js';

const SAMPLE_COUNT = 3;
const SEVERITY_ORDER = ['critical', 'serious', 'moderate', 'minor'];

export interface LockedFinding {
  ruleId: string;
  impact: string;
  description: string;
  instances: number;
}

export interface ReportPreviewInfo {
  level: 'preview';
  shownIssues: number;
  lockedIssues: number;
  findings: LockedFinding[];
}

export type PreviewReport = FullReport & { access: ReportPreviewInfo };

type AnyIssue = { ruleId: string; impact: string; description: string };

const severityRank = (impact: string): number => {
  const rank = SEVERITY_ORDER.indexOf(impact);
  return rank === -1 ? SEVERITY_ORDER.length : rank;
};

/** The most severe findings, one per rule while there are enough rules to choose from. */
function pickSamples(issues: AnyIssue[]): Set<AnyIssue> {
  const bySeverity = [...issues].sort((a, b) => severityRank(a.impact) - severityRank(b.impact));
  const rules = new Set<string>();
  const firstOfRule = bySeverity.filter(issue => !rules.has(issue.ruleId) && rules.add(issue.ruleId));
  const rest = bySeverity.filter(issue => !firstOfRule.includes(issue));
  return new Set([...firstOfRule, ...rest].slice(0, SAMPLE_COUNT));
}

/**
 * The free version of a report: every score and count, three findings in full,
 * and no selector, HTML or page insight for anything else. The details are
 * removed here, not hidden in the client.
 */
export function toPreviewReport(report: FullReport): PreviewReport {
  const all: AnyIssue[] = [
    ...report.sharedComponents.flatMap(component => component.issues),
    ...report.pageSpecificIssues.flatMap(page => page.issues),
  ];
  const samples = pickSamples(all);

  const findings = new Map<string, LockedFinding>();
  for (const { ruleId, impact, description } of all) {
    const known = findings.get(ruleId);
    if (known) known.instances++;
    else findings.set(ruleId, { ruleId, impact, description, instances: 1 });
  }

  return {
    ...report,
    sharedComponents: report.sharedComponents
      .map(component => ({ ...component, issues: component.issues.filter(issue => samples.has(issue)) }))
      .filter(component => component.issues.length > 0),
    pageSpecificIssues: report.pageSpecificIssues
      .map(page => {
        const issues = page.issues.filter(issue => samples.has(issue));
        return { ...page, issues, issueCount: issues.length };
      })
      .filter(page => page.issues.length > 0),
    conformance: {
      ...report.conformance,
      criteria: report.conformance.criteria.map(criterion => ({
        ...criterion,
        reviews: criterion.reviews.map(review => ({ ...review, pages: [], samples: [] })),
      })),
    },
    pageInsights: [],
    access: {
      level: 'preview',
      shownIssues: samples.size,
      lockedIssues: all.length - samples.size,
      findings: [...findings.values()].sort(
        (a, b) => severityRank(a.impact) - severityRank(b.impact) || b.instances - a.instances,
      ),
    },
  };
}
