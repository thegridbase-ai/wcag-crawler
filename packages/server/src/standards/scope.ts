import { WCAG_CRITERIA, type WcagCriterion, type WcagLevel, type WcagVersion } from './wcag-criteria.js';

export const WCAG_VERSIONS: WcagVersion[] = ['2.0', '2.1', '2.2'];
export const WCAG_LEVELS: WcagLevel[] = ['A', 'AA', 'AAA'];

const VERSION_RANK: Record<WcagVersion, number> = { '2.0': 0, '2.1': 1, '2.2': 2 };
const LEVEL_RANK: Record<WcagLevel, number> = { A: 0, AA: 1, AAA: 2 };

export interface WcagTarget {
  version: WcagVersion;
  level: WcagLevel;
}

/** Normalise a stored config (legacy scans have no level and only 2.1/2.2). */
export function resolveTarget(config: { wcagVersion?: string; wcagLevel?: string } | null | undefined): WcagTarget {
  const version = (WCAG_VERSIONS as string[]).includes(config?.wcagVersion ?? '')
    ? (config!.wcagVersion as WcagVersion)
    : '2.1';
  const level = (WCAG_LEVELS as string[]).includes(config?.wcagLevel ?? '')
    ? (config!.wcagLevel as WcagLevel)
    : 'AA';
  return { version, level };
}

/** Criteria a conformance claim at this version and level must meet, in WCAG order. */
export function criteriaInScope(target: WcagTarget): WcagCriterion[] {
  return WCAG_CRITERIA.filter(criterion => {
    if (VERSION_RANK[criterion.since] > VERSION_RANK[target.version]) return false;
    if (criterion.removedIn && VERSION_RANK[criterion.removedIn] <= VERSION_RANK[target.version]) return false;
    return LEVEL_RANK[criterion.level] <= LEVEL_RANK[target.level];
  });
}

/**
 * axe-core tags for a target. axe tags rules by the version and level that
 * introduced the criterion (wcag2a, wcag21aa, wcag22aa ...), so a 2.2 AA scan
 * runs every 2.0, 2.1 and 2.2 rule at levels A and AA.
 */
export function axeTagsFor(target: WcagTarget): string[] {
  const versionPrefixes: Record<WcagVersion, string> = { '2.0': 'wcag2', '2.1': 'wcag21', '2.2': 'wcag22' };
  const levelSuffixes: Record<WcagLevel, string> = { A: 'a', AA: 'aa', AAA: 'aaa' };
  const tags: string[] = [];
  for (const version of WCAG_VERSIONS) {
    if (VERSION_RANK[version] > VERSION_RANK[target.version]) continue;
    for (const level of WCAG_LEVELS) {
      if (LEVEL_RANK[level] > LEVEL_RANK[target.level]) continue;
      tags.push(`${versionPrefixes[version]}${levelSuffixes[level]}`);
    }
  }
  return tags;
}

export function isCriterionInScope(id: string, target: WcagTarget): boolean {
  return criteriaInScope(target).some(criterion => criterion.id === id);
}

export function describeTarget(target: WcagTarget): string {
  return `WCAG ${target.version} Level ${target.level}`;
}
