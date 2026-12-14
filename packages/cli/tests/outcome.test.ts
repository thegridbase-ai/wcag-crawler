import { describe, expect, it } from 'vitest';
import type { FullReport } from '../../server/src/services/report.service.js';
import { evaluateOutcome } from '../src/outcome.js';

function reportWith(score: number, critical: number, failingIds: string[]): FullReport {
  return {
    summary: { score, bySeverity: { critical, serious: 0, moderate: 0, minor: 0 } },
    conformance: {
      criteria: [
        ...failingIds.map(id => ({ id, status: 'fail' })),
        { id: '2.4.2', status: 'pass' },
        { id: '1.2.1', status: 'manual' },
      ],
    },
  } as unknown as FullReport;
}

const noGates = { threshold: 0, failOnCritical: false, failOnCriteria: false };

describe('evaluateOutcome', () => {
  it('passes ungated when no failure condition is set, whatever was found', () => {
    expect(evaluateOutcome(reportWith(10, 5, ['1.1.1']), noGates)).toEqual({
      passed: true,
      gated: false,
      reasons: [],
    });
  });

  it('fails below the threshold and passes at it', () => {
    expect(evaluateOutcome(reportWith(79, 0, []), { ...noGates, threshold: 80 })).toMatchObject({
      passed: false,
      reasons: ['score 79 is below the threshold of 80'],
    });
    expect(evaluateOutcome(reportWith(80, 0, []), { ...noGates, threshold: 80 })).toMatchObject({
      passed: true,
      gated: true,
    });
  });

  it('fails on critical issues only when asked', () => {
    const report = reportWith(90, 2, []);
    expect(evaluateOutcome(report, noGates).passed).toBe(true);
    expect(evaluateOutcome(report, { ...noGates, failOnCritical: true }).reasons).toEqual([
      '2 critical issue(s) found',
    ]);
  });

  it('fails on failing criteria and names them', () => {
    const outcome = evaluateOutcome(reportWith(90, 0, ['1.1.1', '1.4.3']), { ...noGates, failOnCriteria: true });
    expect(outcome.reasons).toEqual(['2 success criteria fail automated checks (1.1.1, 1.4.3)']);
  });

  it('uses the singular for one failing criterion', () => {
    const outcome = evaluateOutcome(reportWith(90, 0, ['1.1.1']), { ...noGates, failOnCriteria: true });
    expect(outcome.reasons).toEqual(['1 success criterion fails automated checks (1.1.1)']);
  });

  it('reports every reason at once', () => {
    const outcome = evaluateOutcome(reportWith(50, 1, ['4.1.2']), {
      threshold: 60,
      failOnCritical: true,
      failOnCriteria: true,
    });
    expect(outcome.passed).toBe(false);
    expect(outcome.reasons).toHaveLength(3);
  });
});
