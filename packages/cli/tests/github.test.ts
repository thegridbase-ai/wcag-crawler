import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { FullReport } from '../../server/src/services/report.service.js';
import { formatAnnotations, formatJobSummary, formatOutputs, publishToGitHub } from '../src/github.js';

const report = {
  scan: { root_url: 'http://localhost:3000/' },
  summary: {
    score: 64,
    totalIssuesDeduplicated: 5,
    totalIssuesRaw: 12,
    bySeverity: { critical: 2, serious: 3, moderate: 4, minor: 3 },
    ruleCountBySeverity: { critical: 1, serious: 2, moderate: 1, minor: 1 },
  },
  conformance: {
    target: { label: 'WCAG 2.2 Level AA' },
    pagesTested: 4,
    counts: { fail: 2, review: 3, manual: 17, pass: 25, na: 8 },
    verdictText: 'Does not conform to WCAG 2.2 Level AA: 2 success criteria have failures found by automated checks.',
    criteria: [
      { id: '1.1.1', name: 'Non-text Content', status: 'fail', failures: [{ ruleId: 'image-alt', pages: 3 }] },
      {
        id: '4.1.2',
        name: 'Name, Role, Value',
        status: 'fail',
        failures: [{ ruleId: 'button-name', pages: 4 }, { ruleId: 'label', pages: 1 }],
      },
      { id: '2.4.2', name: 'Page Titled', status: 'pass', failures: [] },
    ],
  },
} as unknown as FullReport;

const failed = { passed: false, gated: true, reasons: ['score 64 is below the threshold of 90'] };

let dir: string | null = null;
afterEach(async () => {
  if (dir) await rm(dir, { recursive: true, force: true });
  dir = null;
});

describe('GitHub Actions integration', () => {
  it('formats step outputs with the Action output names', () => {
    expect(formatOutputs(report, 'accesspulse-report')).toBe([
      'score=64',
      'total-issues=5',
      'critical-count=2',
      'serious-count=3',
      'moderate-count=4',
      'minor-count=3',
      'failing-criteria=1.1.1,4.1.2',
      'manual-criteria=20',
      'report-dir=accesspulse-report',
      '',
    ].join('\n'));
  });

  it('annotates failing criteria and failed conditions with escaped workflow commands', () => {
    expect(formatAnnotations(report, failed)).toEqual([
      '::warning title=WCAG 1.1.1 Non-text Content::Fails automated checks: image-alt',
      '::warning title=WCAG 4.1.2 Name%2C Role%2C Value::Fails automated checks: button-name, label',
      '::error title=AccessPulse::Accessibility check failed: score 64 is below the threshold of 90',
    ]);
  });

  it('writes a job summary with the failing criteria table and the result', () => {
    const markdown = formatJobSummary(report, failed);
    expect(markdown).toContain('## AccessPulse: WCAG 2.2 Level AA');
    expect(markdown).toContain('| Site | Pages tested | Score | Issues |');
    expect(markdown).toContain('| **64/100** |');
    expect(markdown).toContain('| Critical | 2 | 1 |');
    expect(markdown).toContain('| 4.1.2 Name, Role, Value | `button-name`, `label` | 4 |');
    expect(markdown).toContain('20 criteria still need a person to test them');
    expect(markdown).toContain('**Failed:** score 64 is below the threshold of 90.');
    expect(formatJobSummary(report, { passed: true, gated: false, reasons: [] })).toContain('No failure condition was set');
  });

  it('only acts inside GitHub Actions', async () => {
    dir = await mkdtemp(join(tmpdir(), 'accesspulse-gh-'));
    const env = { GITHUB_OUTPUT: join(dir, 'out'), GITHUB_STEP_SUMMARY: join(dir, 'summary') };

    expect(await publishToGitHub(report, failed, 'r', env)).toEqual([]);
    await expect(readFile(env.GITHUB_OUTPUT)).rejects.toThrow();

    const lines = await publishToGitHub(report, failed, 'r', { ...env, GITHUB_ACTIONS: 'true' });
    expect(lines).toHaveLength(3);
    expect(await readFile(env.GITHUB_OUTPUT, 'utf-8')).toContain('failing-criteria=1.1.1,4.1.2\n');
    expect(await readFile(env.GITHUB_STEP_SUMMARY, 'utf-8')).toContain('## AccessPulse');
  });
});
