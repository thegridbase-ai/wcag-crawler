import type { FullReport } from './report.service.js';
import { vpatRemarkFor, vpatTermFor, type CriterionResult } from '../standards/conformance.js';

function esc(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const TERM_CLASS: Record<string, string> = {
  'Supports': 'supports',
  'Partially Supports': 'partial',
  'Does Not Support': 'fails',
  'Not Applicable': 'na',
  'Not Evaluated': 'ne',
};

function table(title: string, rows: CriterionResult[], pagesTested: number): string {
  if (rows.length === 0) return '';
  return `
  <h2>${esc(title)}</h2>
  <table>
    <thead><tr><th scope="col">Criteria</th><th scope="col">Conformance Level</th><th scope="col">Remarks and Explanations</th></tr></thead>
    <tbody>
      ${rows.map(c => {
        const term = vpatTermFor(c, pagesTested);
        return `<tr>
        <th scope="row"><a href="https://www.w3.org/WAI/WCAG22/quickref/#${esc(c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))}">${esc(c.id)} ${esc(c.name)}</a> <span class="lvl">(Level ${c.level}${c.since !== '2.0' ? `, ${c.since}` : ''})</span></th>
        <td><span class="term ${TERM_CLASS[term]}">${esc(term)}</span></td>
        <td>${esc(vpatRemarkFor(c, pagesTested))}</td>
      </tr>`;
      }).join('')}
    </tbody>
  </table>`;
}

/**
 * Draft Accessibility Conformance Report (VPAT 2.x WCAG section) built only
 * from automated evidence. It is clearly marked as a draft: a person must test
 * every "Not Evaluated" row and review every remark before it is published.
 */
export function generateVpatHtml(report: FullReport): string {
  const { scan, conformance } = report;
  const date = new Date(scan.completed_at || scan.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const hostname = (() => { try { return new URL(scan.root_url).hostname; } catch { return scan.root_url; } })();
  const byLevel = (level: string) => conformance.criteria.filter(c => c.level === level);
  const checks = Object.entries(conformance.checksRun)
    .map(([id, pages]) => `<li>${esc(id)}: ${pages} page(s)</li>`).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Draft Accessibility Conformance Report – ${esc(hostname)}</title>
<style>
  :root { color-scheme: light; }
  body { font: 15px/1.55 system-ui, -apple-system, "Segoe UI", sans-serif; color: #111827; margin: 0; background: #fff; }
  main { max-width: 1040px; margin: 0 auto; padding: 40px 24px 64px; }
  h1 { font-size: 28px; margin: 0 0 4px; }
  h2 { font-size: 20px; margin: 40px 0 12px; }
  .draft { border: 2px solid #b45309; background: #fffbeb; color: #78350f; padding: 14px 16px; border-radius: 10px; margin: 20px 0; }
  .meta { display: grid; grid-template-columns: max-content 1fr; gap: 6px 16px; margin: 16px 0; }
  .meta dt { font-weight: 600; }
  .meta dd { margin: 0; }
  table { width: 100%; border-collapse: collapse; font-size: 14px; }
  th, td { border: 1px solid #d1d5db; padding: 10px 12px; text-align: left; vertical-align: top; }
  thead th { background: #f3f4f6; }
  tbody th { font-weight: 600; width: 32%; }
  tbody th a { color: #1d4ed8; }
  .lvl { font-weight: 400; color: #4b5563; }
  .term { display: inline-block; padding: 2px 8px; border-radius: 999px; font-weight: 600; font-size: 13px; white-space: nowrap; }
  .supports { background: #dcfce7; color: #14532d; }
  .partial { background: #fef3c7; color: #78350f; }
  .fails { background: #fee2e2; color: #7f1d1d; }
  .na { background: #e5e7eb; color: #1f2937; }
  .ne { background: #e0e7ff; color: #1e1b4b; }
  ul { padding-left: 20px; }
  footer { margin-top: 48px; color: #4b5563; font-size: 13px; }
  @media print { main { padding: 0; } a { color: inherit; } }
</style>
</head>
<body>
<main>
  <h1>Accessibility Conformance Report (draft)</h1>
  <p>Based on VPAT® 2.5 – WCAG edition · ${esc(conformance.target.label)}</p>
  <div class="draft" role="note">
    <strong>Draft generated from automated testing.</strong> Automated checks find failures but cannot confirm conformance.
    Every “Not Evaluated” row needs manual testing, and every remark must be reviewed by a qualified person before this report is shared.
  </div>
  <dl class="meta">
    <dt>Product</dt><dd>${esc(hostname)}</dd>
    <dt>URL</dt><dd>${esc(scan.root_url)}</dd>
    <dt>Report date</dt><dd>${esc(date)}</dd>
    <dt>Standard</dt><dd>${esc(conformance.target.label)}</dd>
    <dt>Pages tested</dt><dd>${conformance.pagesTested}</dd>
    <dt>Evaluation methods</dt><dd>Automated: axe-core rules, keyboard walk with real Tab presses, reflow at 320 CSS px, text spacing override, input purpose and field contrast checks, cross-page comparison. Manual: not yet performed.</dd>
  </dl>
  <h2>Summary</h2>
  <p>${esc(conformance.verdictText)}</p>
  <h2>Automated checks run</h2>
  <ul>${checks}</ul>
  <h2>Terms</h2>
  <ul>
    <li><strong>Supports</strong>: the functionality meets the criterion without known defects.</li>
    <li><strong>Partially Supports</strong>: some functionality does not meet the criterion.</li>
    <li><strong>Does Not Support</strong>: the majority of functionality does not meet the criterion.</li>
    <li><strong>Not Applicable</strong>: the criterion is not relevant to the product.</li>
    <li><strong>Not Evaluated</strong>: the criterion has not been evaluated.</li>
  </ul>
  ${table('Table 1: Success Criteria, Level A', byLevel('A'), conformance.pagesTested)}
  ${table('Table 2: Success Criteria, Level AA', byLevel('AA'), conformance.pagesTested)}
  ${table('Table 3: Success Criteria, Level AAA', byLevel('AAA'), conformance.pagesTested)}
  <h2>Limitations</h2>
  <ul>${conformance.limitations.map(l => `<li>${esc(l)}</li>`).join('')}</ul>
  <footer>Generated by AccessPulse. “VPAT” is a registered service mark of the Information Technology Industry Council (ITI).</footer>
</main>
</body>
</html>`;
}
