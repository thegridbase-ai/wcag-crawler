import { fixGuideFor } from '../standards/fix-guides.js';
import type { CriterionResult } from '../standards/conformance.js';
import type { FullReport } from './report.service.js';

/** Elements listed per problem; report.json has every one. */
const MAX_PLACES = 25;
const MAX_PAGES_PER_PLACE = 3;

const IMPACT_ORDER = ['critical', 'serious', 'moderate', 'minor'];
const IMPACT_MEANING: Record<string, string> = {
  critical: 'Blocks some people completely',
  serious: 'Makes the page very hard to use',
  moderate: 'Causes some difficulty',
  minor: 'Small annoyance',
};

interface Place {
  selector: string;
  html: string;
  detail: string | null;
  shared: string | null;
  pages: string[];
}

interface Problem {
  ruleId: string;
  title: string;
  impact: string;
  criteria: string[];
  helpUrl: string;
  places: Place[];
  pages: Set<string>;
}

const SHARED_PLACES: Record<string, string> = {
  header: 'In the header',
  nav: 'In the menu',
  footer: 'In the footer',
  aside: 'In the sidebar',
  'duplicate-page': 'On the same page at several addresses',
};

/** One entry per kind of problem, worst first, with every place it was found. */
export function groupProblems(report: Pick<FullReport, 'sharedComponents' | 'pageSpecificIssues'>): Problem[] {
  const problems = new Map<string, Problem>();

  const add = (
    issue: FullReport['pageSpecificIssues'][number]['issues'][number] | FullReport['sharedComponents'][number]['issues'][number],
    pages: string[],
    shared: string | null,
  ) => {
    const problem = problems.get(issue.ruleId) ?? {
      ruleId: issue.ruleId,
      title: fixGuideFor(issue.ruleId)?.problem ?? issue.description,
      impact: issue.impact,
      criteria: issue.wcagCriteria,
      helpUrl: issue.helpUrl,
      places: [],
      pages: new Set<string>(),
    };
    for (const page of pages) problem.pages.add(page);
    // The same element on another page is one place to fix, not two.
    const same = problem.places.find(p => p.selector === issue.target && p.html === issue.htmlSnippet);
    if (same) {
      same.pages = [...new Set([...same.pages, ...pages])];
    } else {
      problem.places.push({
        selector: issue.target,
        html: issue.htmlSnippet,
        detail: describeFailure(issue.ruleId, issue.failureSummary),
        shared,
        pages,
      });
    }
    problems.set(issue.ruleId, problem);
  };

  for (const component of report.sharedComponents) {
    for (const issue of component.issues) {
      add(issue, issue.affectedPageUrls.length > 0 ? issue.affectedPageUrls : component.pageUrls, SHARED_PLACES[component.region] ?? 'Repeated on several pages');
    }
  }
  for (const page of report.pageSpecificIssues) {
    for (const issue of page.issues) add(issue, [page.url], null);
  }

  const rank = (impact: string) => (IMPACT_ORDER.includes(impact) ? IMPACT_ORDER.indexOf(impact) : IMPACT_ORDER.length);
  return [...problems.values()].sort((a, b) => rank(a.impact) - rank(b.impact) || b.places.length - a.places.length);
}

/** The measured detail (a contrast ratio, a size), without axe-core's list of every possible fix. */
function describeFailure(ruleId: string, summary: string | null | undefined): string | null {
  if (!summary) return null;
  if (ruleId.startsWith('ap-')) return summary;
  const lines = summary
    .split('\n')
    .map(line => line.trim())
    .filter(line => line && !/^Fix (any|all) of the following:$/i.test(line));
  return lines.length > 0 && lines.length <= 2 ? lines.join(' ') : null;
}

export function generateExportHtml(report: FullReport | null): string {
  if (!report) return '';

  const { scan, summary, conformance, skippedPages = [], pageInsights = [] } = report;
  const host = hostOf(scan.root_url);
  const date = new Date(scan.completed_at || scan.created_at || Date.now())
    .toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const problems = groupProblems(report);
  const places = problems.reduce((total, problem) => total + problem.places.length, 0);
  const criteria = new Map((conformance?.criteria ?? []).map(c => [c.id, c]));
  const byStatus = (status: CriterionResult['status']) => (conformance?.criteria ?? []).filter(c => c.status === status);
  const failing = byStatus('fail').length;
  const byHand = [...byStatus('review'), ...byStatus('manual')];
  const standard = conformance?.target.label ?? 'WCAG 2.1 Level AA';
  const pagesTested = conformance?.pagesTested ?? summary.totalPages;
  const pagesFailed = conformance?.pagesFailed ?? 0;

  const headline = problems.length === 0
    ? 'The automated checks found no problems'
    : `${count(problems.length, 'kind')} of problem to fix`;
  const intro = problems.length === 0
    ? `That does not prove the site is accessible. ${count(byHand.length, 'rule')} still ${byHand.length === 1 ? 'needs' : 'need'} a person.`
    : `They appear in ${count(places, 'place')} on ${count(new Set(problems.flatMap(p => [...p.pages])).size, 'page')}` +
      `${failing > 0 ? ` and break ${count(failing, 'rule')} of ${standard}` : ''}. Start at the top: the worst ones come first.`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Accessibility report for ${esc(host)}</title>
<style>${CSS}</style>
</head>
<body>
<a class="skip" href="#problems">Skip to the problems</a>
<main>
  <header class="tile">
    <p class="muted">Accessibility report</p>
    <h1>${esc(host)}</h1>
    <p class="muted wrap">${esc(scan.root_url)}</p>
    <dl class="facts">
      <div><dt>Standard</dt><dd>${esc(standard)}</dd></div>
      <div><dt>Pages tested</dt><dd>${pagesTested}${pagesFailed > 0 ? ` (${pagesFailed} could not be tested)` : ''}</dd></div>
      <div><dt>Score</dt><dd>${summary.score} out of 100</dd></div>
      <div><dt>Date</dt><dd>${esc(date)}</dd></div>
    </dl>
  </header>

  <section class="tile accent" aria-labelledby="result">
    <h2 id="result">${esc(headline)}</h2>
    <p>${esc(intro)}</p>
    ${conformance ? statusList(conformance.counts) : ''}
  </section>

  ${problems.length > 0 ? `
  <section class="tile" id="problems" aria-labelledby="problems-heading">
    <h2 id="problems-heading">Problems at a glance</h2>
    <div class="scroll" tabindex="0" role="region" aria-label="Table of problems">
    <table>
      <thead><tr><th scope="col">Problem</th><th scope="col">Severity</th><th scope="col" class="num">Places</th><th scope="col" class="num">Pages</th></tr></thead>
      <tbody>${problems.map(p => `
        <tr><th scope="row"><a href="#${esc(p.ruleId)}">${esc(p.title)}</a></th><td>${severity(p.impact)}</td><td class="num">${p.places.length}</td><td class="num">${p.pages.size}</td></tr>`).join('')}
      </tbody>
    </table>
    </div>
  </section>

  <h2 class="section">How to fix each one</h2>
  ${problems.map(p => problemSection(p, criteria)).join('')}` : '<div id="problems"></div>'}

  ${byHand.length > 0 ? `
  <section class="tile" aria-labelledby="by-hand">
    <h2 id="by-hand">Still to check by hand</h2>
    <p>No scanner can decide these ${byHand.length} rules on its own. Open one to see what to do.</p>
    ${byHand.map(manualCheck).join('')}
  </section>` : ''}

  ${byStatus('pass').length > 0 ? `
  <section class="tile" aria-labelledby="passed">
    <h2 id="passed">No problems found</h2>
    <p>The checks for these rules ran and found nothing. Most of them cover only part of the rule.</p>
    <ul class="columns">${byStatus('pass').map(c => `<li>${esc(c.id)} ${esc(c.name)}</li>`).join('')}</ul>
  </section>` : ''}

  ${pageInsights.length > 0 || skippedPages.length > 0 ? `
  <section class="tile" aria-labelledby="pages">
    <h2 id="pages">Pages</h2>
    ${pageInsights.length > 0 ? `<details><summary>${count(pageInsights.length, 'page')} tested</summary>
    <ul class="wrap">${pageInsights.map(p => `<li>${link(p.url)}</li>`).join('')}</ul></details>` : ''}
    ${skippedPages.length > 0 ? `<details><summary>${count(skippedPages.length, 'page')} skipped</summary>
    <ul class="wrap">${skippedPages.map(p => `<li>${esc(p.url)} (${esc(p.reasonLabel)})</li>`).join('')}</ul></details>` : ''}
  </section>` : ''}

  <section class="tile" aria-labelledby="methods">
    <h2 id="methods">How this was tested</h2>
    <p>AccessPulse opened each page in a real browser, ran the axe-core rules and pressed Tab to walk through the page.
    It also checked zoom, text spacing and form fields. It did not submit any form.</p>
    <p><strong>What this report cannot tell you.</strong> Automated testing finds only a subset of accessibility problems.
    This report does not certify WCAG, ADA, Section 508 or European Accessibility Act compliance, and it does not replace
    manual testing by a person with assistive technology.</p>
  </section>

  <footer>Made with <a href="https://wcag.thegridbase.com">AccessPulse</a>, a free and open source accessibility checker.</footer>
</main>
</body>
</html>`;
}

const STATUS_LABELS: Array<[CriterionResult['status'], string]> = [
  ['fail', 'fail'],
  ['review', 'need a closer look'],
  ['manual', 'to check by hand'],
  ['pass', 'no problems found'],
  ['na', 'do not apply'],
];

function statusList(counts: Record<CriterionResult['status'], number>): string {
  const items = STATUS_LABELS.filter(([status]) => counts[status] > 0)
    .map(([status, label]) => `<li><strong>${counts[status]}</strong> ${label}</li>`);
  return `<p class="counts-label" id="counts">WCAG rules</p><ul class="counts" aria-labelledby="counts">${items.join('')}</ul>`;
}

function problemSection(problem: Problem, criteria: Map<string, CriterionResult>): string {
  const guide = fixGuideFor(problem.ruleId);
  const shown = problem.places.slice(0, MAX_PLACES);
  const hidden = problem.places.length - shown.length;
  const rules = problem.criteria.map(id => `${id}${criteria.has(id) ? ` ${criteria.get(id)!.name}` : ''}`).join(', ');

  return `
  <section class="tile problem" id="${esc(problem.ruleId)}" aria-labelledby="${esc(problem.ruleId)}-title">
    <h3 id="${esc(problem.ruleId)}-title">${esc(problem.title)}</h3>
    <p class="muted">${severity(problem.impact)} ${esc(IMPACT_MEANING[problem.impact] ?? '')}${rules ? ` · WCAG ${esc(rules)}` : ''}</p>
    ${guide ? `
    <h4>How to fix it</h4>
    <p>${esc(guide.solution)}</p>
    <div class="examples">
      <figure><figcaption>Before</figcaption><pre class="before"><code>${esc(guide.before)}</code></pre></figure>
      <figure><figcaption>After</figcaption><pre class="after"><code>${esc(guide.after)}</code></pre></figure>
    </div>` : `
    <p>${esc(problem.places[0]?.detail ?? '')}</p>`}
    ${problem.helpUrl ? `<p><a href="${esc(problem.helpUrl)}">Learn more about this rule<span class="hidden">: ${esc(problem.title)}</span></a></p>` : ''}
    <details${problem.places.length <= 3 ? ' open' : ''}>
      <summary>Where it is: ${count(problem.places.length, 'place')} on ${count(problem.pages.size, 'page')}</summary>
      <ol class="places">${shown.map(placeItem).join('')}</ol>
      ${hidden > 0 ? `<p>And ${hidden} more. The JSON report lists every one.</p>` : ''}
    </details>
  </section>`;
}

function placeItem(place: Place): string {
  const pages = place.pages.slice(0, MAX_PAGES_PER_PLACE).map(link).join(', ');
  const more = place.pages.length - MAX_PAGES_PER_PLACE;
  return `<li>
        ${place.html ? `<pre><code>${esc(place.html)}</code></pre>` : ''}
        ${place.detail ? `<p>${esc(place.detail)}</p>` : ''}
        <p class="muted wrap">${place.shared ? `${esc(place.shared)}, so one fix covers ${count(place.pages.length, 'page')}: ` : 'On '}${pages}${more > 0 ? ` and ${more} more` : ''}</p>
        <p class="muted wrap">Selector: <code>${esc(place.selector)}</code></p>
      </li>`;
}

function manualCheck(criterion: CriterionResult): string {
  const reviews = criterion.reviews.map(r => `<li>${esc(r.message)}${r.pages.length > 0 ? ` (${count(r.pages.length, 'page')})` : ''}</li>`).join('');
  return `<details>
      <summary>${esc(criterion.id)} ${esc(criterion.name)}${criterion.status === 'review' ? ' <span class="tag review">Needs a closer look</span>' : ''}</summary>
      <p>${esc(criterion.howToTest)}</p>
      ${reviews ? `<p>What the scan noticed:</p><ul>${reviews}</ul>` : ''}
    </details>`;
}

function severity(impact: string): string {
  const known = IMPACT_ORDER.includes(impact) ? impact : 'minor';
  return `<span class="tag ${known}">${known.charAt(0).toUpperCase()}${known.slice(1)}</span>`;
}

function link(url: string): string {
  return /^https?:\/\//i.test(url) ? `<a href="${esc(url)}">${esc(url)}</a>` : esc(url);
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

function count(n: number, noun: string): string {
  return `${n} ${noun}${n === 1 ? '' : 's'}`;
}

function esc(text: string): string {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const CSS = `
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #efede8; color: #121212; font: 16px/1.55 system-ui, -apple-system, "Segoe UI", sans-serif; }
  main { max-width: 920px; margin: 0 auto; padding: 24px 16px 48px; }
  .tile { background: #fff; border-radius: 22px; padding: 24px; margin: 0 0 16px; }
  .accent { background: #c6f35e; }
  h1, h2, h3 { line-height: 1.2; margin: 0 0 8px; letter-spacing: -0.01em; overflow-wrap: anywhere; }
  h1 { font-size: 32px; }
  h2 { font-size: 24px; }
  h3 { font-size: 20px; }
  h4 { font-size: 16px; margin: 16px 0 4px; }
  .section { margin: 32px 0 12px 8px; }
  p { margin: 0 0 12px; max-width: 72ch; }
  a { color: #3b2a8c; }
  a:focus-visible, summary:focus-visible, .scroll:focus-visible { outline: 3px solid #121212; outline-offset: 2px; }
  .muted { color: #5e5b55; font-size: 14px; }
  .wrap { overflow-wrap: anywhere; }
  .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .skip { position: absolute; left: -9999px; }
  .skip:focus { left: 16px; top: 16px; background: #121212; color: #fff; padding: 10px 16px; border-radius: 999px; z-index: 1; }
  .facts { display: flex; flex-wrap: wrap; gap: 12px 32px; margin: 16px 0 0; }
  .facts dt { color: #5e5b55; font-size: 14px; }
  .facts dd { margin: 0; font-weight: 600; }
  .counts-label { font-weight: 600; margin: 16px 0 6px; }
  .counts { display: flex; flex-wrap: wrap; gap: 8px; list-style: none; margin: 0; padding: 0; }
  .counts li { background: #fff; border-radius: 999px; padding: 6px 14px; }
  .scroll { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; }
  th, td { text-align: left; padding: 10px 12px 10px 0; border-top: 1px solid #e7e4dd; vertical-align: top; }
  thead th { border-top: 0; color: #5e5b55; font-size: 14px; font-weight: 600; }
  tbody th { font-weight: 500; }
  tbody a { display: inline-block; min-height: 24px; }
  .num { text-align: right; padding-right: 0; width: 60px; }
  .tag { display: inline-block; padding: 1px 10px; border-radius: 999px; font-size: 13px; font-weight: 600; white-space: nowrap; }
  .critical { background: #ffd9d4; color: #7a1508; }
  .serious { background: #ffe2cf; color: #7a3204; }
  .moderate { background: #ffe9b8; color: #5c4a12; }
  .minor { background: #d3ecff; color: #0f4c75; }
  .review { background: #dcd3ff; color: #3b2a8c; }
  pre { margin: 0 0 8px; padding: 12px 14px; background: #f4f2ed; border-radius: 12px; white-space: pre-wrap; overflow-wrap: anywhere; }
  code { font: 13.5px/1.5 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  .examples { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr)); gap: 12px; margin: 12px 0; }
  figure { margin: 0; min-width: 0; }
  figcaption { font-size: 14px; font-weight: 600; margin-bottom: 4px; }
  .before { background: #ffeee4; }
  .after { background: #e3f5e4; }
  details { border-top: 1px solid #e7e4dd; }
  summary { cursor: pointer; padding: 10px 0; font-weight: 600; }
  .places { margin: 0; padding-left: 24px; }
  .places > li { margin-bottom: 16px; }
  .places p { margin-bottom: 4px; }
  .columns { columns: 280px; padding-left: 20px; margin: 0; }
  footer { padding: 16px 8px; color: #5e5b55; font-size: 14px; }
  @media print {
    body { background: #fff; font-size: 12px; }
    .muted, .facts dt, thead th, figcaption, code, .tag { font-size: 11px; }
    main { max-width: none; padding: 0; }
    .tile { border: 1px solid #cfcbc2; border-radius: 12px; padding: 16px; }
    .places > li, figure, tr { break-inside: avoid; }
    h2, h3, h4, summary { break-after: avoid; }
    .skip { display: none; }
  }
`;
