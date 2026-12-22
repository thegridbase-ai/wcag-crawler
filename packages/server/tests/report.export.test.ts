import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { DEEP_RULES } from '../src/checks/deep-checks.js';
import { fixGuideFor } from '../src/standards/fix-guides.js';
import { axeTagsFor } from '../src/standards/scope.js';
import { generateExportHtml, groupProblems } from '../src/services/html-report.js';
import type { FullReport } from '../src/services/report.service.js';

// axe-core is a dependency of @axe-core/playwright, not of this package.
const require = createRequire(import.meta.url);
const axe = createRequire(require.resolve('@axe-core/playwright'))('axe-core') as {
  getRules(tags: string[]): Array<{ ruleId: string }>;
};

// Minimal report fixture — enough for the HTML exporter to render.
function makeReport(): FullReport {
  return {
    scan: {
      id: 'scan_test',
      root_url: 'https://example.com',
      status: 'complete',
      total_pages: 2,
    } as FullReport['scan'],
    summary: {
      score: 82,
      totalPages: 2,
      totalIssuesRaw: 5,
      totalIssuesDeduplicated: 3,
      totalRuleTypes: 2,
      bySeverity: { critical: 0, serious: 1, moderate: 2, minor: 2 },
      ruleCountBySeverity: { critical: 0, serious: 1, moderate: 1, minor: 1 },
      topRules: [],
    },
    sharedComponents: [],
    pageSpecificIssues: [],
    skippedPages: [],
  };
}

describe('exported HTML report content', () => {
  const issue = (over: Record<string, unknown>) => ({
    ruleId: 'image-alt', impact: 'critical', description: 'Ensure <img> elements have alternative text', target: 'img.logo',
    htmlSnippet: '<img src="/logo.png">', helpUrl: 'https://dequeuniversity.com/rules/axe/4.14/image-alt', wcagCriteria: ['1.1.1'],
    failureSummary: 'Fix any of the following:\n  Element does not have an alt attribute', ...over,
  });
  const report = {
    ...makeReport(),
    sharedComponents: [{
      id: 'sc_1', label: 'Shared Header', region: 'header', pageCount: 2, pageUrls: ['https://example.com/', 'https://example.com/a'],
      issues: [issue({ ruleId: 'button-name', target: 'header button', htmlSnippet: '<button></button>', affectedPages: 2, affectedPageUrls: ['https://example.com/', 'https://example.com/a'] })],
    }],
    pageSpecificIssues: [
      { url: 'https://example.com/', title: 'Home', sourceUrl: null, issueCount: 2, issues: [issue({}), issue({ ruleId: 'color-contrast', impact: 'serious', target: 'p.note', htmlSnippet: '<p class="note">',
        failureSummary: 'Fix any of the following:\n  Element has insufficient color contrast of 2.1 (foreground color: #bbbbbb)' })] },
      { url: 'https://example.com/a', title: 'A', sourceUrl: null, issueCount: 1, issues: [issue({})] },
    ],
  } as unknown as FullReport;

  it('shows where each problem is and how to fix it', () => {
    const html = generateExportHtml(report);
    expect(html).toContain('3 kinds of problem to fix');
    expect(html).toContain('Image has no text alternative');
    expect(html).toContain('&lt;img src=&quot;/logo.png&quot;&gt;');
    expect(html).toContain('Selector: <code>img.logo</code>');
    expect(html).toContain('In the header, so one fix covers 2 pages');
    expect(html).toContain('insufficient color contrast of 2.1');
    // Page content is escaped, never rendered.
    expect(html).not.toContain('<img src="/logo.png">');
  });

  it('counts the same element on two pages as one place, worst problems first', () => {
    const problems = groupProblems(report);
    expect(problems.map(p => p.ruleId)).toEqual(['button-name', 'image-alt', 'color-contrast']);
    expect(problems[1].places).toHaveLength(1);
    expect(problems[1].pages.size).toBe(2);
  });

  it('says that a clean result proves nothing', () => {
    const html = generateExportHtml(makeReport());
    expect(html).toContain('The automated checks found no problems');
    expect(html).toContain('does not prove the site is accessible');
  });
});

describe('fix guides', () => {
  it('cover every rule a scan can report', () => {
    const tags = axeTagsFor({ version: '2.2', level: 'AAA' });
    const rules = [...axe.getRules(tags).map(rule => rule.ruleId), ...Object.keys(DEEP_RULES)];
    expect(rules.length).toBeGreaterThan(70);
    expect(rules.filter(id => !fixGuideFor(id))).toEqual([]);
  });
});

describe('exported HTML report limitations', () => {
  it('states the limits of automated testing', () => {
    const html = generateExportHtml(makeReport());

    // Renders the report shell.
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('What this report cannot tell you');

    // Accurate limitation language must be present.
    expect(html).toContain('does not certify');
    expect(html).toContain('Section 508');
    expect(html).toMatch(/European Accessibility Act|EAA/);
    expect(html).toMatch(/manual (evaluation|testing|review)/i);
    expect(html).toMatch(/subset/i);
  });

  it('does not overstate coverage as full compliance', () => {
    const html = generateExportHtml(makeReport());

    expect(html).not.toMatch(/full\s+WCAG[^<]*compliance/i);
    expect(html).not.toMatch(/certifies\s+(WCAG|compliance)/i);
    expect(html).not.toMatch(/guarantees?\s+compliance/i);
  });
});
