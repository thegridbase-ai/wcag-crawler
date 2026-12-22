import { useState, useMemo } from 'react';
import { ChevronDown, ChevronRight, Layers } from 'lucide-react';
import type { Issue } from '../../types';
import { mergeByRule, type ProblemGroup } from '../../lib/problem-groups';
import { IssueCard } from './IssueCard';

interface PageIssuesProps {
  pages: ProblemGroup[];
}

interface GroupedPage {
  basePath: string;
  title: string;
  pages: ProblemGroup[];
  isShared: boolean;
  issues: Issue[];
  uniqueIssueCount: number;
  sourceUrl?: string | null;
}

function getBasePath(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return url;
  }
}

function isValidUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function PageIssues({ pages }: PageIssuesProps) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(pages.slice(0, 1).map(page => getBasePath(page.url))));
  const [groupByPath, setGroupByPath] = useState(true);

  const groupedPages = useMemo(() => {
    if (!groupByPath) {
      return pages.map(page => ({
        basePath: page.url,
        title: page.title || page.url,
        pages: [page],
        isShared: page.isShared,
        issues: page.issues,
        uniqueIssueCount: page.issues.length,
        sourceUrl: page.sourceUrl,
      }));
    }

    const groups = new Map<string, GroupedPage>();

    for (const page of pages) {
      const basePath = getBasePath(page.url);

      if (groups.has(basePath)) {
        const group = groups.get(basePath)!;
        group.pages.push(page);
        group.issues.push(...page.issues);
      } else {
        groups.set(basePath, {
          basePath,
          title: page.title || basePath,
          pages: [page],
          isShared: page.isShared,
          issues: [...page.issues],
          uniqueIssueCount: 0,
          sourceUrl: page.sourceUrl,
        });
      }
    }

    for (const group of groups.values()) {
      group.issues = mergeByRule(group.issues);
      group.uniqueIssueCount = group.issues.length;
    }

    return Array.from(groups.values());
  }, [pages, groupByPath]);

  const toggleExpand = (key: string) => {
    const newExpanded = new Set(expanded);
    if (newExpanded.has(key)) {
      newExpanded.delete(key);
    } else {
      newExpanded.add(key);
    }
    setExpanded(newExpanded);
  };

  if (pages.length === 0) {
    return (
      <div className="tile">
        <p className="text-foreground-muted">No problems to show.</p>
        <p className="text-sm text-foreground-muted mt-1">
          If you turned off a severity above, turn it on to see more.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Group toggle */}
      <div className="flex items-center justify-end mb-4">
        <button
          onClick={() => setGroupByPath(!groupByPath)}
          aria-pressed={groupByPath}
          className="filter-pill"
        >
          <Layers className="w-3.5 h-3.5" />
          Group similar pages
        </button>
      </div>

      <div className="space-y-3">
        {groupedPages.map((group) => (
          <div key={group.basePath} className="card">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <h3>
                  <button
                    type="button"
                    onClick={() => toggleExpand(group.basePath)}
                    aria-expanded={expanded.has(group.basePath)}
                    className="flex min-h-[32px] w-full items-center gap-2 text-left font-medium text-foreground"
                  >
                    {expanded.has(group.basePath)
                      ? <ChevronDown className="h-5 w-5 flex-shrink-0 text-foreground-muted" aria-hidden="true" />
                      : <ChevronRight className="h-5 w-5 flex-shrink-0 text-foreground-muted" aria-hidden="true" />}
                    <span className="min-w-0 wrap-anywhere">{group.title}</span>
                  </button>
                </h3>
                <div className="flex flex-col gap-0.5 pl-7 text-meta text-foreground-muted">
                  {isValidUrl(group.pages[0].url) && (
                    <a href={group.pages[0].url} target="_blank" rel="noopener noreferrer" className="wrap-anywhere hover:text-link">
                      {group.basePath}<span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  )}
                  {group.isShared && <span>Fix it once and every page that uses it is fixed.</span>}
                  {group.sourceUrl && <span className="wrap-anywhere">Linked from {group.sourceUrl}</span>}
                </div>
              </div>
              {group.pages.length > 1 && <span className="tag tone-violet mt-1 flex-shrink-0">{group.pages.length} pages</span>}
              <span className="tag tone-urgent mt-1 flex-shrink-0">
                {group.uniqueIssueCount} {groupByPath ? (group.uniqueIssueCount === 1 ? 'kind of problem' : 'kinds of problem') : (group.uniqueIssueCount === 1 ? 'problem' : 'problems')}
              </span>
            </div>

            {expanded.has(group.basePath) && (
              <div className="mt-4 pt-4 border-t border-hairline space-y-3">
                {group.issues.map((issue, index) => (
                  <IssueCard key={`${issue.ruleId}-${issue.target}-${index}`} issue={issue} showAffectedPages={group.isShared} />
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
