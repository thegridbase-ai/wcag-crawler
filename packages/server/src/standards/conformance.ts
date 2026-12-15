import { criteriaInScope, describeTarget, type WcagTarget } from './scope.js';
import { criterionFromTag, type Automation, type Dependency, type WcagCriterion } from './wcag-criteria.js';
import type { PageCheckRow } from '../models/page-check.model.js';
import type { ProbeTarget } from '../checks/page-probes.js';

/**
 * Criterion-by-criterion conformance matrix.
 *
 * The matrix only ever says what was tested. A criterion with no automated
 * failures is "passed automated checks", never "supports", unless automation
 * decides it in practice. Everything else is marked for manual testing with a
 * recipe, so the report is honest about its own limits.
 */

export type CriterionStatus = 'fail' | 'review' | 'pass' | 'manual' | 'na';

export interface ConformanceIssueInput {
  page_id: string;
  axe_rule_id: string;
  help: string | null;
  help_url: string | null;
  impact: string;
  wcag_tags: string[];
}

export interface ConformancePageInput {
  id: string;
  url: string;
  title: string | null;
}

export interface CriterionRuleSummary {
  ruleId: string;
  help: string;
  helpUrl: string;
  impact: string;
  instances: number;
  pages: number;
}

export interface CriterionReviewSummary {
  ruleId: string;
  source: string;
  message: string;
  helpUrl: string | null;
  instances: number;
  pages: string[];
  samples: ProbeTarget[];
}

export interface CriterionResult {
  id: string;
  name: string;
  level: WcagCriterion['level'];
  principle: WcagCriterion['principle'];
  since: WcagCriterion['since'];
  automation: Automation;
  status: CriterionStatus;
  howToTest: string;
  failures: CriterionRuleSummary[];
  reviews: CriterionReviewSummary[];
  evidence: string[];
  note: string | null;
}

export interface SiteChecks {
  pagesCompared: number;
  duplicateTitles: Array<{ title: string; pages: string[] }>;
  navigation: { pagesWithNav: number; consistent: boolean | null; inconsistentPages: string[]; commonItems: string[] };
  help: { pagesWithHelp: number; missingOn: string[]; items: string[] };
  multipleWays: { search: number; sitemap: boolean; nav: number };
}

export interface ConformanceReport {
  target: WcagTarget & { label: string };
  pagesTested: number;
  /** Pages that were meant to be tested but failed to load or ran out of memory. */
  pagesFailed: number;
  checksRun: Record<string, number>;
  counts: Record<CriterionStatus, number>;
  verdict: 'fails' | 'no-automated-failures' | 'not-tested';
  verdictText: string;
  criteria: CriterionResult[];
  site: SiteChecks;
  limitations: string[];
}

const CHECK_LABELS: Record<string, string> = {
  axe: 'axe-core rules',
  keyboard: 'keyboard walk (real Tab presses)',
  reflow: 'reflow at 320 CSS px',
  'text-spacing': 'text spacing override',
  autocomplete: 'input purpose (autocomplete) check',
  'field-contrast': 'form field border contrast',
  inventory: 'page inventory',
  'reading-order': 'simulated screen reader reading order',
  site: 'cross-page comparison',
};

export function criteriaOfTags(tags: string[]): string[] {
  return [...new Set(tags.map(criterionFromTag).filter((id): id is string => id !== null))];
}

function sameOrder(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((item, i) => item === b[i]);
}

export function computeSiteChecks(pages: ConformancePageInput[], checks: PageCheckRow[]): SiteChecks {
  const urlById = new Map(pages.map(p => [p.id, p.url]));
  const withInventory = checks.filter(c => c.data.inventory && urlById.has(c.page_id));

  const byTitle = new Map<string, string[]>();
  for (const row of withInventory) {
    const title = (row.data.inventory!.title || '').trim();
    if (!title) continue;
    const list = byTitle.get(title) ?? [];
    list.push(urlById.get(row.page_id)!);
    byTitle.set(title, list);
  }
  const duplicateTitles = [...byTitle.entries()]
    .filter(([, urls]) => urls.length > 1)
    .map(([title, urls]) => ({ title, pages: urls.slice(0, 10) }))
    .slice(0, 10);

  // Consistent navigation: shared nav items should keep the same relative order.
  const navPages = withInventory.filter(r => (r.data.inventory!.navLinks || []).length >= 3);
  let commonItems: string[] = [];
  let consistent: boolean | null = null;
  const inconsistentPages: string[] = [];
  if (navPages.length >= 2) {
    const freq = new Map<string, number>();
    for (const row of navPages) {
      for (const item of new Set(row.data.inventory!.navLinks)) freq.set(item, (freq.get(item) ?? 0) + 1);
    }
    const threshold = Math.ceil(navPages.length * 0.8);
    const common = new Set([...freq.entries()].filter(([, n]) => n >= threshold).map(([item]) => item));
    const orders = navPages.map(row => ({
      url: urlById.get(row.page_id)!,
      order: row.data.inventory!.navLinks.filter((item, i, all) => common.has(item) && all.indexOf(item) === i),
    }));
    const tally = new Map<string, number>();
    for (const o of orders) tally.set(o.order.join('\u0001'), (tally.get(o.order.join('\u0001')) ?? 0) + 1);
    const reference = [...tally.entries()].sort((a, b) => b[1] - a[1])[0]?.[0].split('\u0001') ?? [];
    commonItems = reference.filter(Boolean);
    for (const o of orders) {
      const sharedReference = reference.filter(item => o.order.includes(item));
      if (o.order.length >= 2 && !sameOrder(o.order, sharedReference)) inconsistentPages.push(o.url);
    }
    consistent = commonItems.length >= 2 ? inconsistentPages.length === 0 : null;
  }

  const helpPages = withInventory.filter(r => (r.data.inventory!.helpItems || []).length > 0);
  const helpItems = [...new Set(helpPages.flatMap(r => r.data.inventory!.helpItems))].slice(0, 8);
  const missingOn = helpPages.length > 0
    ? withInventory.filter(r => (r.data.inventory!.helpItems || []).length === 0).map(r => urlById.get(r.page_id)!).slice(0, 10)
    : [];

  return {
    pagesCompared: withInventory.length,
    duplicateTitles,
    navigation: { pagesWithNav: navPages.length, consistent, inconsistentPages: inconsistentPages.slice(0, 10), commonItems },
    help: { pagesWithHelp: helpPages.length, missingOn, items: helpItems },
    multipleWays: {
      search: withInventory.filter(r => r.data.inventory!.searchForm).length,
      sitemap: withInventory.some(r => r.data.inventory!.sitemapLink),
      nav: navPages.length,
    },
  };
}

function featureDetected(dep: Dependency, checks: PageCheckRow[]): boolean | null {
  const inventories = checks.map(c => c.data.inventory).filter(Boolean);
  if (inventories.length === 0) return null;
  switch (dep) {
    case 'media':
    case 'audio':
      return inventories.some(i => i!.videos + i!.audios + i!.mediaEmbeds > 0);
    case 'live-media':
      return inventories.some(i => i!.videos + i!.audios + i!.mediaEmbeds > 0) ? null : false;
    case 'forms':
      return inventories.some(i => i!.formControls > 0);
    case 'auth':
      return inventories.some(i => i!.passwordFields > 0);
  }
}

const NA_NOTES: Record<Dependency, string> = {
  media: 'No audio or video was detected on the scanned pages.',
  audio: 'No audio or video was detected on the scanned pages.',
  'live-media': 'No audio or video was detected on the scanned pages.',
  forms: 'No form fields were detected on the scanned pages.',
  auth: 'No sign-in (password) fields were detected on the scanned pages.',
};

export function buildConformance(
  target: WcagTarget,
  pages: ConformancePageInput[],
  issues: ConformanceIssueInput[],
  checks: PageCheckRow[],
  pagesFailed = 0,
): ConformanceReport {
  const urlById = new Map(pages.map(p => [p.id, p.url]));
  const scopedChecks = checks.filter(c => urlById.has(c.page_id));
  const site = computeSiteChecks(pages, scopedChecks);

  const checksRun: Record<string, number> = {};
  for (const row of scopedChecks) {
    for (const id of new Set(row.data.ran)) checksRun[id] = (checksRun[id] ?? 0) + 1;
  }
  if (site.pagesCompared >= 2) checksRun.site = site.pagesCompared;

  // Failures grouped by criterion, then by rule.
  const failuresByCriterion = new Map<string, Map<string, CriterionRuleSummary & { pageSet: Set<string> }>>();
  for (const issue of issues) {
    for (const criterion of criteriaOfTags(issue.wcag_tags)) {
      const rules: Map<string, CriterionRuleSummary & { pageSet: Set<string> }> = failuresByCriterion.get(criterion) ?? new Map();
      const rule = rules.get(issue.axe_rule_id) ?? {
        ruleId: issue.axe_rule_id,
        help: issue.help || issue.axe_rule_id,
        helpUrl: issue.help_url || '',
        impact: issue.impact,
        instances: 0,
        pages: 0,
        pageSet: new Set<string>(),
      };
      rule.instances++;
      rule.pageSet.add(issue.page_id);
      rules.set(issue.axe_rule_id, rule);
      failuresByCriterion.set(criterion, rules);
    }
  }

  // Review items grouped by criterion, then by rule.
  const reviewsByCriterion = new Map<string, Map<string, CriterionReviewSummary>>();
  const addReview = (criterion: string, review: Omit<CriterionReviewSummary, 'pages' | 'instances' | 'samples'>, url: string | null, count: number, samples: ProbeTarget[]) => {
    const map: Map<string, CriterionReviewSummary> = reviewsByCriterion.get(criterion) ?? new Map();
    const existing = map.get(review.ruleId) ?? { ...review, instances: 0, pages: [], samples: [] };
    existing.instances += count;
    if (url && !existing.pages.includes(url) && existing.pages.length < 20) existing.pages.push(url);
    for (const s of samples) {
      if (existing.samples.length < 4 && !existing.samples.some(x => x.selector === s.selector)) existing.samples.push(s);
    }
    map.set(review.ruleId, existing);
    reviewsByCriterion.set(criterion, map);
  };
  for (const row of scopedChecks) {
    const url = urlById.get(row.page_id) ?? null;
    for (const review of row.data.reviews) {
      for (const criterion of review.criteria) {
        addReview(criterion, { ruleId: review.ruleId, source: review.source, message: review.message, helpUrl: review.helpUrl ?? null }, url, review.count, review.samples);
      }
    }
  }

  // Cross-page reviews.
  for (const dup of site.duplicateTitles) {
    addReview('2.4.2', {
      ruleId: 'ap-duplicate-title', source: 'site',
      message: `${dup.pages.length} pages share the title "${dup.title}". Titles should tell pages apart.`,
      helpUrl: 'https://www.w3.org/WAI/WCAG22/Understanding/page-titled.html',
    }, null, dup.pages.length, dup.pages.slice(0, 4).map(url => ({ selector: url, html: '', label: dup.title })));
  }
  if (site.navigation.consistent === false) {
    addReview('3.2.3', {
      ruleId: 'ap-navigation-order', source: 'site',
      message: `Shared navigation items appear in a different order on ${site.navigation.inconsistentPages.length} page(s). Expected order: ${site.navigation.commonItems.join(' › ')}.`,
      helpUrl: 'https://www.w3.org/WAI/WCAG22/Understanding/consistent-navigation.html',
    }, null, site.navigation.inconsistentPages.length, site.navigation.inconsistentPages.slice(0, 4).map(url => ({ selector: url, html: '', label: '' })));
  }
  if (site.help.pagesWithHelp > 0 && site.help.missingOn.length > 0) {
    addReview('3.2.6', {
      ruleId: 'ap-help-missing', source: 'site',
      message: `A help mechanism (${site.help.items.slice(0, 3).join(', ')}) appears on ${site.help.pagesWithHelp} page(s) but not on ${site.help.missingOn.length}. Check that repeated help stays in the same place.`,
      helpUrl: 'https://www.w3.org/WAI/WCAG22/Understanding/consistent-help.html',
    }, null, site.help.missingOn.length, site.help.missingOn.slice(0, 4).map(url => ({ selector: url, html: '', label: '' })));
  }
  if (site.pagesCompared >= 2 && site.multipleWays.search === 0 && !site.multipleWays.sitemap) {
    addReview('2.4.5', {
      ruleId: 'ap-multiple-ways', source: 'site',
      message: site.multipleWays.nav > 0
        ? 'Only a navigation menu was found. Check for a second way to reach pages: search, a site map, or related links.'
        : 'No search, site map or shared navigation was found. Check how users can locate pages.',
      helpUrl: 'https://www.w3.org/WAI/WCAG22/Understanding/multiple-ways.html',
    }, null, 1, []);
  }

  const criteria: CriterionResult[] = [];
  for (const c of criteriaInScope(target)) {
    const failures = [...(failuresByCriterion.get(c.id)?.values() ?? [])]
      .map(({ pageSet, ...rule }) => ({ ...rule, pages: pageSet.size }))
      .sort((a, b) => b.instances - a.instances);
    const reviews = [...(reviewsByCriterion.get(c.id)?.values() ?? [])].sort((a, b) => b.instances - a.instances);

    const evidence: string[] = [];
    for (const check of c.checks) {
      if (check === 'inventory' || check === 'reading-order') continue; // informational only
      if (check === 'axe') {
        const pagesPassed = scopedChecks.filter(r => r.data.axePassed.includes(c.id)).length;
        if (pagesPassed > 0) evidence.push(`axe-core rules for ${c.id} passed on ${pagesPassed} page(s)`);
        continue;
      }
      if (check === 'site') {
        if (site.pagesCompared >= 2) evidence.push(`Compared across ${site.pagesCompared} pages`);
        continue;
      }
      const pagesRan = checksRun[check] ?? 0;
      if (pagesRan > 0) evidence.push(`${CHECK_LABELS[check] ?? check} ran on ${pagesRan} page(s)`);
    }

    let status: CriterionStatus;
    let note: string | null = null;
    if (c.id === '4.1.1') {
      status = 'pass';
      note = 'Per the W3C errata for WCAG 2.0 and 2.1, 4.1.1 Parsing is always satisfied for HTML and XML content.';
    } else if (failures.length > 0) {
      status = 'fail';
    } else if (c.dependsOn && featureDetected(c.dependsOn, scopedChecks) === false) {
      status = 'na';
      note = NA_NOTES[c.dependsOn];
    } else if (reviews.length > 0) {
      status = 'review';
    } else if (evidence.length > 0) {
      status = 'pass';
      if (c.automation !== 'auto') note = 'No automated failures. Automated checks cover only part of this criterion; confirm it manually.';
    } else {
      status = 'manual';
    }

    if (c.id === '3.2.6' && status === 'pass' && site.help.pagesWithHelp === 0) {
      status = 'manual';
      note = 'No repeated help mechanism (contact, help or chat link) was detected. If the site offers help, check it stays in the same place.';
    }

    criteria.push({
      id: c.id,
      name: c.name,
      level: c.level,
      principle: c.principle,
      since: c.since,
      automation: c.automation,
      status,
      howToTest: c.howToTest,
      failures,
      reviews,
      evidence,
      note,
    });
  }

  const counts: Record<CriterionStatus, number> = { fail: 0, review: 0, pass: 0, manual: 0, na: 0 };
  for (const c of criteria) counts[c.status]++;

  const pagesTested = scopedChecks.length;
  let verdict: ConformanceReport['verdict'];
  let verdictText: string;
  if (pagesTested === 0) {
    verdict = 'not-tested';
    verdictText = 'No pages were tested, so nothing can be said about conformance.';
  } else if (counts.fail > 0) {
    verdict = 'fails';
    const failing = counts.fail === 1 ? '1 success criterion has failures' : `${counts.fail} success criteria have failures`;
    verdictText = `Does not conform to ${describeTarget(target)}: ${failing} found by automated checks.`;
  } else {
    verdict = 'no-automated-failures';
    verdictText = `No automated failures against ${describeTarget(target)}. ${counts.review + counts.manual} criteria still need human review before any conformance claim.`;
  }

  if (pagesTested > 0 && pagesFailed > 0) {
    verdictText += ` ${pagesFailed} of ${pagesTested + pagesFailed} pages could not be tested, so this result is incomplete.`;
  }

  return {
    target: { ...target, label: describeTarget(target) },
    pagesTested,
    pagesFailed,
    checksRun,
    counts,
    verdict,
    verdictText,
    criteria,
    site,
    limitations: [
      'Automated checks can show failures but cannot prove conformance. Criteria marked "manual" or "needs review" must be tested by a person.',
      'Only the pages listed were tested; pages behind sign-in are included only when a sign-in was configured.',
      'Forms were not submitted, so error identification and suggestion (3.3.1, 3.3.3) need manual testing.',
      'The reading-order preview is a simulation (Guidepup Virtual Screen Reader). It is not evidence that NVDA, JAWS or VoiceOver work; test with a real screen reader.',
    ],
  };
}

export type VpatConformance = 'Supports' | 'Partially Supports' | 'Does Not Support' | 'Not Applicable' | 'Not Evaluated';

/**
 * Draft VPAT 2.x conformance term for a criterion. Automated evidence alone
 * only maps to "Supports" where automation decides the criterion; anything
 * else stays "Not Evaluated" until a person tests it.
 */
export function vpatTermFor(c: CriterionResult, pagesTested: number): VpatConformance {
  switch (c.status) {
    case 'fail': {
      const widest = Math.max(0, ...c.failures.map(f => f.pages));
      return pagesTested > 0 && widest >= pagesTested ? 'Does Not Support' : 'Partially Supports';
    }
    case 'na':
      return 'Not Applicable';
    case 'pass':
      return c.automation === 'auto' ? 'Supports' : 'Not Evaluated';
    default:
      return 'Not Evaluated';
  }
}

/** Draft remark for a VPAT row, written from the evidence only. */
export function vpatRemarkFor(c: CriterionResult, pagesTested: number): string {
  if (c.status === 'fail') {
    const parts = c.failures.slice(0, 3).map(f => `${f.help} (${f.instances} instance${f.instances === 1 ? '' : 's'} on ${f.pages} of ${pagesTested} page${pagesTested === 1 ? '' : 's'})`);
    return `Automated testing found: ${parts.join('; ')}.`;
  }
  if (c.status === 'na') return c.note ?? 'Not applicable.';
  if (c.status === 'review') {
    const messages = c.reviews.slice(0, 2).map(r => (/[.!?]$/.test(r.message.trim()) ? r.message.trim() : `${r.message.trim()}.`));
    return `Automated checks flagged items for review: ${messages.join(' ')} Manual evaluation required.`;
  }
  if (c.status === 'pass') {
    if (c.automation === 'auto') return c.note ?? 'Automated checks found no failures.';
    return `No failures found by automated checks (${c.evidence.slice(0, 2).join('; ')}). Manual evaluation required to confirm.`;
  }
  return `Not evaluated by automated testing. Manual test: ${c.howToTest}`;
}
