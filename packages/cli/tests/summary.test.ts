import { describe, expect, it } from 'vitest';
import type { FullReport } from '../../server/src/services/report.service.js';
import { formatSummary } from '../src/summary.js';

const failing = Array.from({ length: 10 }, (_, i) => ({ id: `1.${i}.1`, name: `Criterion ${i}`, status: 'fail' }));

const report = {
  scan: { root_url: 'https://example.com/' },
  summary: {
    score: 72,
    totalIssuesDeduplicated: 4,
    totalIssuesRaw: 9,
    bySeverity: { critical: 1, serious: 2, moderate: 3, minor: 3 },
  },
  skippedPages: [{ url: 'https://example.com/old' }],
  conformance: {
    target: { label: 'WCAG 2.2 Level AA' },
    pagesTested: 5,
    counts: { fail: 10, review: 1, manual: 20, pass: 15, na: 4 },
    verdictText: 'Does not conform to WCAG 2.2 Level AA: 10 success criteria have failures found by automated checks.',
    criteria: failing,
  },
} as unknown as FullReport;

describe('formatSummary', () => {
  it('lists the key numbers, the first failing criteria and the reports', () => {
    const text = formatSummary(report, ['out/report.html'], { passed: false, gated: true, reasons: ['score 72 is below the threshold of 80'] });
    expect(text).toContain('Pages tested  5 (1 skipped)');
    expect(text).toContain('Score         72/100');
    expect(text).toContain('Issues        4 after deduplication, 9 occurrences (critical 1, serious 2, moderate 3, minor 3)');
    expect(text).toContain('Criteria      fail 10, needs review 1, manual 20, no automated failures 15, not applicable 4');
    expect(text).toContain('1.0.1 Criterion 0; ');
    expect(text).toContain('1.7.1 Criterion 7; and 2 more');
    expect(text).toContain('Reports\n  out/report.html');
    expect(text.endsWith('Result: failed, score 72 is below the threshold of 80')).toBe(true);
  });

  it('says how to gate a build when no failure condition was set', () => {
    const text = formatSummary(report, [], { passed: true, gated: false, reasons: [] });
    expect(text).not.toContain('Reports');
    expect(text.endsWith('Result: done (add --threshold, --fail-on-critical or --fail-on-criteria to fail a build)')).toBe(true);
    expect(formatSummary(report, [], { passed: true, gated: true, reasons: [] }).endsWith('Result: passed')).toBe(true);
  });
});
