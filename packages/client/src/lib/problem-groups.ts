import type { Issue, PageIssue, SharedComponent } from '../types';

export interface ProblemGroup extends PageIssue {
  /** Found on several pages in the same place, so one fix covers them all. */
  isShared: boolean;
}

const REGION_TITLES: Record<string, string> = {
  header: 'Header',
  nav: 'Menu',
  footer: 'Footer',
  aside: 'Sidebar',
  'duplicate-page': 'Same page at several addresses',
};
const REPEATED_TITLE = 'Repeated on several pages';

/**
 * What the Problems tab lists: first the parts that pages share, then each page.
 * The server reports every repeated element on its own; people get one group.
 */
export function problemGroups(
  sharedComponents: SharedComponent[],
  pageSpecificIssues: PageIssue[],
  isShown: (issue: Issue) => boolean,
): ProblemGroup[] {
  const shared = new Map<string, ProblemGroup>();
  for (const component of sharedComponents) {
    const title = REGION_TITLES[component.region] ?? REPEATED_TITLE;
    const key = component.region === 'duplicate-page' ? component.id : title;
    const group = shared.get(key) ?? { url: key, title, sourceUrl: null, issues: [], issueCount: 0, isShared: true };
    group.issues.push(...component.issues.filter(isShown));
    shared.set(key, group);
  }

  const pages = pageSpecificIssues.map(page => ({ ...page, issues: page.issues.filter(isShown), isShared: false }));
  return [...shared.values(), ...pages]
    .map(group => ({ ...group, issueCount: group.issues.length }))
    .filter(group => group.issues.length > 0);
}

const SEVERITY_ORDER: Issue['impact'][] = ['critical', 'serious', 'moderate', 'minor'];

/** One entry per kind of problem, worst first, with every place and page it was found on. */
export function mergeByRule(issues: Issue[]): Issue[] {
  const byRule = new Map<string, Issue & { allTargets: string[] }>();
  for (const issue of issues) {
    const entry = byRule.get(issue.ruleId);
    if (!entry) {
      byRule.set(issue.ruleId, { ...issue, allTargets: issue.target ? [issue.target] : [] });
      continue;
    }
    if (issue.target && !entry.allTargets.includes(issue.target)) entry.allTargets.push(issue.target);
    if (issue.affectedPageUrls) {
      entry.affectedPageUrls = [...new Set([...(entry.affectedPageUrls ?? []), ...issue.affectedPageUrls])];
    }
  }
  return [...byRule.values()].sort((a, b) => SEVERITY_ORDER.indexOf(a.impact) - SEVERITY_ORDER.indexOf(b.impact));
}
