import { useEffect, useState, useMemo, useRef, type KeyboardEvent } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, Loader2, RefreshCw, Filter, Check, ChevronDown, FileText, FileDown, Wrench, FileCheck2, Braces } from 'lucide-react';
import { reportApi, scanApi, type ExportFormat } from '../lib/api';
import { scanStorage } from '../lib/storage';
import { configForRescan } from '../lib/rescan-config';
import { buyerPack } from '../lib/view-as';
import { useAuth } from '../contexts/AuthContext';
import { FullReportLink, LockedFindings, LockedReportCard } from '../components/purchase/LockedReport';
import { ScoreSummary } from '../components/report/ScoreSummary';
import { PagesList } from '../components/report/PagesList';
import { PageIssues } from '../components/report/PageIssues';
import { ConformanceOverview } from '../components/conformance/ConformanceOverview';
import { ConformanceGrid } from '../components/conformance/ConformanceGrid';
import { CriteriaList } from '../components/conformance/CriteriaList';
import { PageInsights } from '../components/conformance/PageInsights';
import type { CriterionStatus, FullReport, Issue, PageSummary, ScanConfig } from '../types';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { ScanUnavailable } from '../components/scan/ScanUnavailable';

type SeverityFilter = 'critical' | 'serious' | 'moderate' | 'minor';
type TabId = 'conformance' | 'issues' | 'pages';

const SEVERITY_CONFIG: Record<SeverityFilter, { label: string; dot: string }> = {
  critical: { label: 'Critical', dot: 'bg-dot-error' },
  serious: { label: 'Serious', dot: 'bg-cat-orange' },
  moderate: { label: 'Moderate', dot: 'bg-dot-warn' },
  minor: { label: 'Minor', dot: 'bg-cat-blue' },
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
  const { viewAs } = useAuth();
  const pack = buyerPack(viewAs);
  const [report, setReport] = useState<FullReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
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

  const handleRescan = async (overrides: Partial<ScanConfig> = {}) => {
    if (!report) return;
    setRescanning(true);
    try {
      const result = await scanApi.create(report.scan.root_url, { ...configForRescan(report.scan.config), ...overrides });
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
    let stale = false;
    reportApi
      .get(id)
      .then((data) => {
        if (stale) return;
        setReport(data);
        if (!data.conformance) setTab('issues');
      })
      .catch((err) => {
        if (stale) return;
        if (err.response?.status === 404) setMissing(true);
        setError(err.response?.data?.error || 'Failed to load report');
      })
      .finally(() => { if (!stale) setLoading(false); });
    scanApi.get(id).then((scan) => { if (scan.pages) setPages(scan.pages); }).catch(() => {});
    return () => { stale = true; };
  }, [id, viewAs]);

  const filteredPages = useMemo(() => {
    if (!report) return [];
    // The free version shows its few samples whatever their severity.
    const filterIssues = (issues: Issue[]) => issues.filter((issue) => report.access || severityFilters.has(issue.impact as SeverityFilter));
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
    list.push({ id: 'pages', label: 'Pages & keyboard', count: report.pageInsights?.length || pages.length });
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
      <div className="tile flex h-96 items-center justify-center" role="status">
        <Loader2 className="spin h-6 w-6 text-foreground-muted" strokeWidth={1.8} aria-hidden="true" />
        <span className="sr-only">Loading report</span>
      </div>
    );
  }

  if (missing && id) return <ScanUnavailable scanId={id} />;

  if (error || !report) {
    return (
      <div className="tile">
        <p className="mb-4 font-semibold text-urgent">{error || 'Report not found'}</p>
        <Link to="/" className="btn btn-line">Go home</Link>
      </div>
    );
  }

  const access = report.access;
  const scanLimit = report.scan.config?.maxPages;
  const canExtend = Boolean(pack && scanLimit && scanLimit < pack.pages);
  const host = (() => { try { return new URL(report.scan.root_url).hostname; } catch { return report.scan.root_url; } })();

  return (
    <div className="flex flex-col gap-4">
      <div className="tile flex flex-wrap items-center gap-3">
        <Link to="/" className="btn-icon" aria-label="Back to home">
          <ArrowLeft className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
        </Link>
        <div className="min-w-0 flex-[1_1_240px]">
          <p className="caps">Accessibility report</p>
          <h1 className="text-section-heading wrap-anywhere">{host}</h1>
          <p className="text-secondary text-foreground-muted wrap-anywhere">{report.scan.root_url}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => handleRescan()} disabled={rescanning} className="btn btn-line">
            {rescanning ? <Loader2 className="spin h-4 w-4" strokeWidth={1.8} aria-hidden="true" /> : <RefreshCw className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />}
            Rescan
          </button>
          {access ? <FullReportLink scanId={report.scan.id} /> : <div className="relative" ref={exportRef}>
            <button
              type="button"
              onClick={() => setExportOpen(!exportOpen)}
              aria-expanded={exportOpen}
              aria-controls="export-menu"
              className="btn btn-accent"
            >
              <Download className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
              Export
              <ChevronDown className={`h-4 w-4 ${exportOpen ? 'rotate-180' : ''}`} strokeWidth={1.8} aria-hidden="true" />
            </button>
            {exportOpen && (
              <ul id="export-menu" className="absolute right-0 top-full z-50 mt-2 flex w-72 max-w-[calc(100vw-32px)] flex-col gap-1 rounded-row border border-hairline bg-tile p-1.5 shadow-[0_30px_80px_rgba(0,0,0,0.35)]">
                {EXPORTS.filter(e => report.conformance || !e.format.toString().startsWith('vpat')).map(item => (
                  <li key={item.format}>
                    <button
                      type="button"
                      className="flex w-full items-start gap-3 rounded-compact px-2 py-2 text-left transition-colors hover:bg-hover"
                      onClick={() => handleDownload(item.format, item.ext)}
                    >
                      <span className="icon-disc bg-soft"><item.icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" /></span>
                      <span className="min-w-0 pt-0.5">
                        <span className="row-title block">{item.label}</span>
                        <span className="block text-meta text-foreground-muted">{item.hint}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>}
        </div>
      </div>

      {pack && (
        <section aria-label="Your purchase" className="tile tile-accent flex flex-wrap items-center gap-x-6 gap-y-4">
          <span className="icon-disc"><Check className="h-4 w-4 text-ink" strokeWidth={2} aria-hidden="true" /></span>
          <div className="min-w-0 flex-[1_1_320px]">
            <p className="text-display-label font-heading">Your full report is unlocked</p>
            <p className="text-secondary">
              {canExtend
                ? `This scan was limited to ${scanLimit} pages. Your report covers up to ${pack.pages}, so run it again to test the rest.`
                : 'Every finding is open, and all downloads are ready.'}
            </p>
          </div>
          {canExtend && (
            <button
              type="button"
              onClick={() => handleRescan({ maxPages: pack.pages, maxDepth: 5 })}
              disabled={rescanning}
              className="btn btn-dark !h-[42px]"
            >
              Scan up to {pack.pages} pages
            </button>
          )}
        </section>
      )}

      {report.conformance && (
        <ConformanceOverview
          conformance={report.conformance}
          deepChecksRequested={report.scan.config?.deepChecks !== false}
        />
      )}

      {access && <LockedReportCard access={access} scanId={report.scan.id} />}

      <div role="tablist" aria-label="Report sections" className="app-bar gap-1 pl-2">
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
            className="nav-pill"
          >
            {t.label}
            {t.count !== undefined && <span className="count-badge">{t.count}</span>}
          </button>
        ))}
      </div>

      {tab === 'conformance' && report.conformance && (
        <div role="tabpanel" id="panel-conformance" aria-labelledby="tab-conformance" className="flex flex-col gap-4">
          <section aria-labelledby="matrix-heading" className="tile">
            <div className="mb-4">
              <h2 id="matrix-heading" className="text-section-heading">Success criteria at a glance</h2>
              <p className="text-secondary text-foreground-muted">Select a criterion to see its evidence and how to test it by hand.</p>
            </div>
            <ConformanceGrid
              criteria={report.conformance.criteria}
              selectedId={selectedCriterion}
              onSelect={(cid) => setSelectedCriterion(cid)}
            />
          </section>
          <section aria-labelledby="criteria-heading" className="tile">
            <h2 id="criteria-heading" className="mb-4 text-section-heading">Criteria</h2>
            <CriteriaList
              criteria={report.conformance.criteria}
              filters={statusFilters}
              onToggleFilter={toggleStatus}
              selectedId={selectedCriterion}
              counts={report.conformance.counts}
              locked={Boolean(access)}
            />
          </section>
          <section aria-labelledby="limits-heading" className="tile tile-butter">
            <h2 id="limits-heading" className="mb-3 text-section-heading">What this report cannot tell you</h2>
            <ul className="divided flex flex-col">
              {report.conformance.limitations.map(l => <li key={l} className="py-2.5 text-secondary">{l}</li>)}
            </ul>
          </section>
        </div>
      )}

      {tab === 'issues' && (
        <div role="tabpanel" id="panel-issues" aria-labelledby="tab-issues" className="flex flex-col gap-4">
          <ScoreSummary summary={report.summary} />
          {access && <LockedFindings access={access} />}
          {access ? (
            <div className="tile">
              <h2 className="text-section-heading">{access.shownIssues} {access.shownIssues === 1 ? 'finding' : 'findings'} in full</h2>
              <p className="text-secondary text-foreground-muted">Open one to see what every finding looks like in the full report.</p>
            </div>
          ) : <div className="tile flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by severity">
              <span className="caps mr-1 flex items-center gap-2">
                <Filter className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />Severity
              </span>
              {(Object.entries(SEVERITY_CONFIG) as [SeverityFilter, typeof SEVERITY_CONFIG[SeverityFilter]][]).map(([severity, config]) => (
                <button
                  key={severity}
                  type="button"
                  aria-pressed={severityFilters.has(severity)}
                  onClick={() => toggleSeverity(severity)}
                  className="filter-pill"
                >
                  <span className={`dot ${config.dot}`} aria-hidden="true" />
                  {config.label}
                  <span className="text-[11.5px] font-bold opacity-80">{report.summary.bySeverity[severity]}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setSeverityFilters(new Set(['critical', 'serious']))} className="btn btn-line btn-sm">
                Critical &amp; serious
              </button>
              <button type="button" onClick={() => setSeverityFilters(new Set(['critical', 'serious', 'moderate', 'minor']))} className="btn btn-line btn-sm">
                Show all
              </button>
            </div>
          </div>}
          <PageIssues pages={filteredPages} />
        </div>
      )}

      {tab === 'pages' && (
        <div role="tabpanel" id="panel-pages" aria-labelledby="tab-pages" className="flex flex-col gap-4">
          <PagesList pages={pages} />
          {access ? (
            <div className="tile flex flex-wrap items-center justify-between gap-4">
              <p className="max-w-[60ch] text-foreground-muted">Keyboard order, reading order and 320 px reflow for each page are in the full report.</p>
              <FullReportLink scanId={report.scan.id} />
            </div>
          ) : <PageInsights insights={report.pageInsights ?? []} />}
        </div>
      )}
    </div>
  );
}
