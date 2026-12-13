import type { CSSProperties } from 'react';
import type { ReportSummary } from '../../types';
import { SEVERITY_COLORS } from '../../lib/constants';

interface ScoreSummaryProps {
  summary: ReportSummary;
}

const SEVERITIES = ['critical', 'serious', 'moderate', 'minor'] as const;

function scoreLabel(score: number): { text: string; tone: string } {
  if (score >= 90) return { text: 'Healthy', tone: 'tone-success' };
  if (score >= 80) return { text: 'Good', tone: 'tone-success' };
  if (score >= 50) return { text: 'Needs improvement', tone: 'tone-neutral' };
  return { text: 'Poor', tone: 'tone-urgent' };
}

export function ScoreSummary({ summary }: ScoreSummaryProps) {
  const label = scoreLabel(summary.score);
  const rules = summary.ruleCountBySeverity;
  const totalRuleSeverityGroups = SEVERITIES.reduce((n, s) => n + (rules?.[s] || 0), 0);
  const hasDistinctRuleCount = summary.totalRuleTypes !== undefined;
  const hasCrossSeverityRules = hasDistinctRuleCount && totalRuleSeverityGroups > summary.totalRuleTypes!;

  return (
    <div className="tiles">
      <div className="tile flex flex-[1_1_260px] items-center gap-5">
        <div className="progress-ring" style={{ '--deg': `${summary.score * 3.6}deg` } as CSSProperties} role="img" aria-label={`Score ${summary.score} out of 100`}>
          <div className="ring-inner bg-soft">
            <span className="stat-num">{summary.score}</span>
          </div>
        </div>
        <div className="min-w-0">
          <p className="caps">Issue score</p>
          <span className={`tag mt-2 ${label.tone}`}>{label.text}</span>
        </div>
      </div>

      <div className="tile flex flex-[1_1_220px] flex-col">
        <div>
          <p className="stat-num">{summary.totalPages}</p>
          <p className="text-meta font-semibold text-foreground-muted">Pages Scanned</p>
        </div>
        <div className="mt-4 border-t border-hairline pt-4">
          <p className="stat-num">{summary.totalIssuesDeduplicated}</p>
          <p className="text-meta font-semibold text-foreground-muted">Deduplicated Findings</p>
        </div>
      </div>

      <div className="tile flex-[2_1_420px]">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <p className="caps">Rule Types by Severity</p>
          <p className="row-title">
            {hasDistinctRuleCount
              ? `${summary.totalRuleTypes} distinct ${summary.totalRuleTypes === 1 ? 'rule' : 'rules'}`
              : `${totalRuleSeverityGroups} ${totalRuleSeverityGroups === 1 ? 'rule group' : 'rule groups'}`}
          </p>
        </div>

        <div className="seg-bar mb-4" aria-hidden="true">
          {SEVERITIES.map(s => (rules?.[s] || 0) > 0 && (
            <span key={s} className={SEVERITY_COLORS[s].bar} style={{ flexGrow: rules![s] }} />
          ))}
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-3">
          {SEVERITIES.map(s => {
            const value = rules?.[s] || 0;
            const rawCount = summary.bySeverity[s] || 0;
            return (
              <div key={s} className="min-w-[80px] border-t border-hairline pt-2">
                <p className="stat-num">{value}</p>
                <p className="flex items-center gap-1.5 text-meta font-semibold">
                  <span className={`dot ${SEVERITY_COLORS[s].dot}`} aria-hidden="true" />
                  {s.charAt(0).toUpperCase() + s.slice(1)} {value === 1 ? 'rule' : 'rules'}
                </p>
                {rawCount > value && <p className="text-meta text-foreground-muted">{rawCount} occurrences</p>}
              </div>
            );
          })}
        </div>
        {hasCrossSeverityRules && (
          <p className="mt-3 hint">A rule can appear in more than one severity group.</p>
        )}
      </div>
    </div>
  );
}
