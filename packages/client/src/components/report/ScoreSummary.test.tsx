import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { ReportSummary } from '../../types';
import { ScoreSummary } from './ScoreSummary';

const summary: ReportSummary = {
  score: 72,
  totalPages: 3,
  totalIssuesRaw: 12,
  totalIssuesDeduplicated: 6,
  totalRuleTypes: 2,
  bySeverity: {
    critical: 0,
    serious: 8,
    moderate: 4,
    minor: 0,
  },
  ruleCountBySeverity: {
    critical: 0,
    serious: 2,
    moderate: 1,
    minor: 0,
  },
  topRules: [],
};

describe('ScoreSummary metric terminology', () => {
  it('tells places to fix apart from kinds of problem', () => {
    const markup = renderToStaticMarkup(<ScoreSummary summary={summary} />);

    expect(markup).toContain('Places to fix');
    expect(markup).toContain('Kinds of problem by severity');
    expect(markup).toContain('2 in total');
    expect(markup).toContain('One kind of problem can have more than one severity');
    expect(markup).not.toContain('2 unique issues');
  });

  it('adds up the severities when an older server omits the total', () => {
    const legacySummary: ReportSummary = {
      ...summary,
      totalRuleTypes: undefined,
    };

    const markup = renderToStaticMarkup(<ScoreSummary summary={legacySummary} />);

    expect(markup).toContain('3 in total');
    expect(markup).not.toContain('undefined');
  });
});