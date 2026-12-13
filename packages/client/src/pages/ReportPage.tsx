import { useEffect, useState, useMemo, useRef, type KeyboardEvent } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, Loader2, RefreshCw, Filter, ChevronDown, FileText, FileDown, Wrench, FileCheck2, Braces } from 'lucide-react';
import { reportApi, scanApi, type ExportFormat } from '../lib/api';
import { scanStorage } from '../lib/storage';
import { configForRescan } from '../lib/rescan-config';
import { ScoreSummary } from '../components/report/ScoreSummary';
import { PagesList } from '../components/report/PagesList';
import { PageIssues } from '../components/report/PageIssues';
import { ConformanceOverview } from '../components/conformance/ConformanceOverview';
import { ConformanceGrid } from '../components/conformance/ConformanceGrid';
import { CriteriaList } from '../components/conformance/CriteriaList';
import { PageInsights } from '../components/conformance/PageInsights';
import type { CriterionStatus, FullReport, Issue, PageSummary } from '../types';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

type SeverityFilter = 'critical' | 'serious' | 'moderate' | 'minor';
type TabId = 'conformance' | 'issues' | 'pages';

const SEVERITY_CONFIG: Record<SeverityFilter, { label: string; activeBg: string }> = {
  critical: { label: 'Critical', activeBg: 'bg-critical text-primary-ink' },
  serious: { label: 'Serious', activeBg: 'bg-serious text-primary-ink' },
  moderate: { label: 'Moderate', activeBg: 'bg-moderate text-primary-ink' },
  minor: { label: 'Minor', activeBg: 'bg-minor text-primary-ink' },
};

const EXPORTS: Array<{ format: ExportFormat | 'fix'; label: string; hint: string; icon: typeof FileText; ext: string }> = [
  { format: 'vpat', label: 'Draft VPAT (HTML)', hint: 'Conformance report, WCAG tables', icon: FileCheck2, ext: 'html' },
  { format: 'vpat-pdf', label: 'Draft VPAT (PDF)', hint: 'Print-ready', icon: FileCheck2, ext: 'pdf' },
  { format: 'html', label: 'Issue report (HTML)', hint: 'Every finding with fixes', icon: FileText, ext: 'html' },
  { format: 'pdf', label: 'Issue report (PDF)', hint: 'Print-ready', icon: FileDown, ext: 'pdf' },
  { format: 'fix', label: 'Fix report (Markdown)', hint: 'For your coding agent', icon: Wrench, ext: 'md' },
  { format: 'json', label: 'Raw data (JSON)', hint: 'For CI and dashboards', icon: Braces, ext: 'json' },
];

export function ReportPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [report, setReport] = useState<FullReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rescanning, setRescanning] = useState(false);
  const [severityFilters, setSeverityFilters] = useState<Set<SeverityFilter>>(new Set(['critical', 'serious']));
  const [statusFilters, setStatusFilters] = useState<Set<CriterionStatus>>(new Set(['fail', 'review']));
  const [selectedCriterion, setSelectedCriterion] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [pages, setPages] = useState<PageSummary[]>([]);
  const [tab, setTab] = useState<TabId>('conformance');
  const exportRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<TabId, HTMLButtonElement | null>>({ conformance: null, issues: null, pages: null });
  useDocumentTitle(report ? `Report for ${(() => { try { return new URL(report.scan.root_url).hostname; } catch { return report.scan.root_url; } })()}` : 'Report');

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) setExportOpen(false);
    };
    const handleEscape = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setExportOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const toggleSeverity = (severity: SeverityFilter) => {
    const next = new Set(severityFilters);
    if (next.has(severity)) next.delete(severity); else next.add(severity);
    setSeverityFilters(next);
  };

  const toggleStatus = (status: CriterionStatus) => {
    const next = new Set(statusFilters);
    if (next.has(status)) next.delete(status); else next.add(status);
    setStatusFilters(next);
  };

  const handleRescan = async () => {
    if (!report) return;
    setRescanning(true);
    try {
      const result = await scanApi.create(report.scan.root_url, configForRescan(report.scan.config));
      scanStorage.add({
        id: result.id,
        url: report.scan.root_url,
        createdAt: new Date().toISOString(),
        accessToken: result.accessToken,
      });
      navigate(`/scans/${result.id}/progress`);
    } catch (err) {
      console.error('Failed to start rescan:', err);
      setRescanning(false);
    }
  };

  const handleDownload = async (format: ExportFormat | 'fix', ext: string) => {
    if (!report) return;
    setExportOpen(false);
    try {
      const blob = format === 'fix'
        ? await reportApi.downloadFixReport(report.scan.id)
        : await reportApi.downloadExport(report.scan.id, format);
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      const base = format === 'fix' ? 'fix-report' : format.startsWith('vpat') ? 'acr-draft' : format === 'json' ? 'accesspulse' : 'a11y-report';
      link.download = `${base}-${report.scan.id}.${ext}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (downloadError) {
      console.error('Failed to download report:', downloadError);
    }
  };

  useEffect(() => {
    if (!id) return;
    reportApi
      .get(id)
      .then((data) => {
        setReport(data);
        if (!data.conformance) setTab('issues');
      })
      .catch((err) => setError(err.response?.data?.error || 'Failed to load report'))
      .finally(() => setLoading(false));
    scanApi.get(id).then((scan) => { if (scan.pages) setPages(scan.pages); }).catch(() => {});
  }, [id]);

  const filteredPages = useMemo(() => {
    if (!report) return [];
    const filterIssues = (issues: Issue[]) => issues.filter((issue) => severityFilters.has(issue.impact as SeverityFilter));
    return [
      ...report.sharedComponents.map((comp) => ({
        url: comp.id,
        title: `Shared: ${comp.label}`,
        sourceUrl: null,
        issues: filterIssues(comp.issues),
        issueCount: filterIssues(comp.issues).length,
        isShared: true,
      })),
      ...report.pageSpecificIssues.map((page) => ({
        ...page,
        issues: filterIssues(page.issues),
        issueCount: filterIssues(page.issues).length,
        isShared: false,
      })),
    ].filter((page) => page.issues.length > 0);
  }, [report, severityFilters]);

  const tabs: Array<{ id: TabId; label: string; count?: number }> = useMemo(() => {
    if (!report) return [];
    const list: Array<{ id: TabId; label: string; count?: number }> = [];
    if (report.conformance) list.push({ id: 'conformance', label: 'Conformance', count: report.conformance.counts.fail });
    list.push({ id: 'issues', label: 'Issues', count: report.summary.totalIssuesDeduplicated });
    list.push({ id: 'pages', label: 'Pages & keyboard', count: report.pageInsights?.length ?? pages.length });
    return list;
  }, [report, pages.length]);

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const index = tabs.findIndex(t => t.id === tab);
    let next = index;
    if (e.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    else return;
    e.preventDefault();
    setTab(tabs[next].id);
    tabRefs.current[tabs[next].id]?.focus();
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center" role="status">
        <Loader2 className="h-8 w-8 animate-spin text-foreground-muted" aria-hidden="true" />
        <span className="sr-only">Loading report</span>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="py-16 text-center">
        <p className="mb-4 text-critical">{error || 'Report not found'}</p>
        <Link to="/" className="btn btn-secondary">Go home</Link>
      </div>
    );
  }

  const host = (() => { try { return new URL(report.scan.root_url).hostname; } catch { return report.scan.root_url; } })();

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <Link to="/" className="btn btn-ghost h-10 w-10 flex-shrink-0 p-0" aria-label="Back to home">
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </Link>
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.14em] text-foreground-muted">Accessibility report</p>
            <h1 className="truncate text-2xl font-bold sm:text-3xl">{host}</h1>
            <p className="truncate text-sm text-foreground-muted">{report.scan.root_url}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={handleRescan} disabled={rescanning} className="btn btn-secondary">
            {rescanning ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <RefreshCw className="h-4 w-4" aria-hidden="true" />}
            Rescan
          </button>
          <div className="relative" ref={exportRef}>
            <button
              type="button"
              onClick={() => setExportOpen(!exportOpen)}
              aria-expanded={exportOpen}
              aria-controls="export-menu"
              className="btn btn-primary"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Export
              <ChevronDown className={`h-4 w-4 transition-transform ${exportOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            {exportOpen && (
              <ul id="export-menu" className="absolute right-0 top-full z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-border bg-surface-2 p-1.5 shadow-float">
                {EXPORTS.filter(e => report.conformance || !e.format.toString().startsWith('vpat')).map(item => (
                  <li key={item.format}>
                    <button
                      type="button"
                      className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors hover:bg-muted"
                      onClick={() => handleDownload(item.format, item.ext)}
                    >
                      <item.icon className="mt-0.5 h-4 w-4 text-foreground-muted" aria-hidden="true" />
                      <span>
                        <span className="block font-medium">{item.label}</span>
                        <span className="block text-xs text-foreground-muted">{item.hint}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {report.conformance && (
        <div className="mb-8">
          <ConformanceOverview conformance={report.conformance} />
        </div>
      )}

      <div role="tablist" aria-label="Report sections" className="mb-6 flex gap-1 overflow-x-auto rounded-full border border-border bg-surface/70 p-1">
        {tabs.map(t => (
          <button
            key={t.id}
            ref={el => { tabRefs.current[t.id] = el; }}
            id={`tab-${t.id}`}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            onKeyDown={onTabKey}
            className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors ${
              tab === t.id ? 'bg-foreground text-background' : 'text-foreground-muted hover:text-foreground'
            }`}
          >
            {t.label}
            {t.count !== undefined && (
              <span className={`rounded-full px-1.5 text-xs ${tab === t.id ? 'bg-background/15' : 'bg-muted'}`}>{t.count}</span>
            )}
          </button>
        ))}
      </div>

      {tab === 'conformance' && report.conformance && (
        <div role="tabpanel" id="panel-conformance" aria-labelledby="tab-conformance" className="space-y-8">
          <section aria-labelledby="matrix-heading">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 id="matrix-heading" className="text-xl font-bold">Success criteria at a glance</h2>
                <p className="text-sm text-foreground-muted">Select a criterion to see its evidence and how to test it by hand.</p>
              </div>
            </div>
            <ConformanceGrid
              criteria={report.conformance.criteria}
              selectedId={selectedCriterion}
              onSelect={(cid) => setSelectedCriterion(cid)}
            />
          </section>
          <section aria-labelledby="criteria-heading">
            <h2 id="criteria-heading" className="mb-4 text-xl font-bold">Criteria</h2>
            <CriteriaList
              criteria={report.conformance.criteria}
              filters={statusFilters}
              onToggleFilter={toggleStatus}
              selectedId={selectedCriterion}
              counts={report.conformance.counts}
            />
          </section>
          <section aria-labelledby="limits-heading" className="rounded-3xl border border-border bg-surface/60 p-6">
            <h2 id="limits-heading" className="mb-3 text-lg font-bold">What this report cannot tell you</h2>
            <ul className="list-inside list-disc space-y-1.5 text-sm text-foreground-muted">
              {report.conformance.limitations.map(l => <li key={l}>{l}</li>)}
            </ul>
          </section>
        </div>
      )}

      {tab === 'issues' && (
        <div role="tabpanel" id="panel-issues" aria-labelledby="tab-issues">
          <div className="mb-8">
            <ScoreSummary summary={report.summary} />
          </div>
          <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3" role="group" aria-label="Filter by severity">
              <span className="flex items-center gap-2 text-sm text-foreground-muted">
                <Filter className="h-4 w-4" aria-hidden="true" />Severity
              </span>
              {(Object.entries(SEVERITY_CONFIG) as [SeverityFilter, typeof SEVERITY_CONFIG[SeverityFilter]][]).map(([severity, config]) => (
                <button
                  key={severity}
                  type="button"
                  aria-pressed={severityFilters.has(severity)}
                  onClick={() => toggleSeverity(severity)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                    severityFilters.has(severity) ? config.activeBg : 'bg-muted text-foreground-muted hover:text-foreground'
                  }`}
                >
                  {config.label}
                  <span className="ml-1 opacity-80">({report.summary.bySeverity[severity]})</span>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 text-xs">
              <button type="button" onClick={() => setSeverityFilters(new Set(['critical', 'serious']))} className="btn btn-ghost px-3 py-1.5 text-xs">
                Critical &amp; serious
              </button>
              <button type="button" onClick={() => setSeverityFilters(new Set(['critical', 'serious', 'moderate', 'minor']))} className="btn btn-ghost px-3 py-1.5 text-xs">
                Show all
              </button>
            </div>
          </div>
          <PageIssues pages={filteredPages} />
        </div>
      )}

      {tab === 'pages' && (
        <div role="tabpanel" id="panel-pages" aria-labelledby="tab-pages" className="space-y-6">
          <PagesList pages={pages} />
          <PageInsights insights={report.pageInsights ?? []} />
        </div>
      )}
    </div>
  );
}
