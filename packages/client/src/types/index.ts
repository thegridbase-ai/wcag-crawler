export type WcagVersion = '2.0' | '2.1' | '2.2';

export type WcagLevel = 'A' | 'AA' | 'AAA';

export type EntitlementTier = 'anonymous' | 'user' | 'admin';

export interface ScanConfig {
  /** Page-count cap. `null` means unlimited (admin tier only). */
  maxPages: number | null;
  maxDepth: number;
  concurrency: number;
  delay: number;
  excludePatterns: string[];
  waitForSelector: string | null;
  respectRobotsTxt: boolean;
  viewport: { width: number; height: number };
  authentication: { authType: 'form' | 'basic'; loginUrl: string; username: string; password: string } | null;
  wcagVersion: WcagVersion;
  /** Conformance level; older scans omit it and mean AA. */
  wcagLevel?: WcagLevel;
  /** Checks beyond axe-core (keyboard, reflow, text spacing ...). Older scans omit it. */
  deepChecks?: boolean;
  /** Effective entitlement tier this scan ran under (returned redacted; never carries credentials). */
  entitlementTier?: EntitlementTier;
}

/** One numeric field the server clamped to the tier caps, disclosed to the client. */
export interface EntitlementAdjustment {
  field: 'maxPages' | 'maxDepth' | 'concurrency';
  // maxPages may be requested/clamped as null (unlimited); depth/concurrency stay numeric.
  requested: number | null;
  applied: number | null;
  limit: number | null;
}

/** Response body of POST /api/scans. effectiveConfig is credential-redacted. */
export interface ScanCreateResponse {
  id: string;
  status: string;
  rootUrl: string;
  entitlement: {
    tier: EntitlementTier;
    adjustments: EntitlementAdjustment[];
  };
  effectiveConfig: ScanConfig;
  /** Returned once for anonymous scans; stored per scan and never sent elsewhere. */
  accessToken?: string;
}

export interface AuthStateResponse {
  authenticated: boolean;
  role: EntitlementTier;
  email?: string;
  name?: string | null;
  pictureUrl?: string | null;
}

export interface Scan {
  id: string;
  root_url: string;
  status: 'pending' | 'crawling' | 'scanning' | 'analyzing' | 'complete' | 'failed';
  config: ScanConfig;
  total_pages: number;
  scanned_pages: number;
  total_issues: number;
  critical_count: number;
  serious_count: number;
  moderate_count: number;
  minor_count: number;
  score: number | null;
  error_message?: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  pages?: PageSummary[];
}

export interface PageSummary {
  id: string;
  url: string;
  title: string | null;
  status: 'pending' | 'scanning' | 'complete' | 'error' | 'skipped';
  issueCount: number;
  skipReason?: string | null;
  httpStatus?: number | null;
}

export interface Issue {
  ruleId: string;
  impact: 'critical' | 'serious' | 'moderate' | 'minor';
  description: string;
  target: string;
  htmlSnippet: string;
  helpUrl: string;
  wcagCriteria: string[];
  failureSummary?: string | null;
  affectedPages?: number;
  affectedPageUrls?: string[]; // List of page URLs where this issue appears
  allTargets?: string[]; // Multiple selectors when issues are grouped
}

export interface SharedComponent {
  id: string;
  label: string;
  region: string;
  pageCount: number;
  pageUrls: string[];
  issues: Issue[];
}

export interface PageIssue {
  url: string;
  title: string | null;
  sourceUrl?: string | null;
  issueCount: number;
  issues: Issue[];
}

export interface ReportSummary {
  score: number;
  totalPages: number;
  totalIssuesRaw: number;
  totalIssuesDeduplicated: number;
  totalRuleTypes?: number;
  bySeverity: {
    critical: number;
    serious: number;
    moderate: number;
    minor: number;
  };
  ruleCountBySeverity: {
    critical: number;
    serious: number;
    moderate: number;
    minor: number;
  };
  topRules: Array<{
    ruleId: string;
    count: number;
    impact: string;
  }>;
}

export interface SkippedPage {
  url: string;
  reason: string;
  reasonLabel: string;
  httpStatus: number | null;
}

export type CriterionStatus = 'fail' | 'review' | 'pass' | 'manual' | 'na';

export interface ProbeTarget {
  selector: string;
  html: string;
  label: string;
}

export interface CriterionResult {
  id: string;
  name: string;
  level: WcagLevel;
  principle: 'Perceivable' | 'Operable' | 'Understandable' | 'Robust';
  since: WcagVersion;
  automation: 'auto' | 'partial' | 'manual';
  status: CriterionStatus;
  howToTest: string;
  failures: Array<{ ruleId: string; help: string; helpUrl: string; impact: string; instances: number; pages: number }>;
  reviews: Array<{ ruleId: string; source: string; message: string; helpUrl: string | null; instances: number; pages: string[]; samples: ProbeTarget[] }>;
  evidence: string[];
  note: string | null;
}

export interface ConformanceReport {
  target: { version: WcagVersion; level: WcagLevel; label: string };
  pagesTested: number;
  /** Missing on reports from older servers. */
  pagesFailed?: number;
  checksRun: Record<string, number>;
  counts: Record<CriterionStatus, number>;
  verdict: 'fails' | 'no-automated-failures' | 'not-tested';
  verdictText: string;
  criteria: CriterionResult[];
  limitations: string[];
}

export interface KeyboardSummary {
  stops: number;
  completed: boolean;
  trap: boolean;
  skipLink: 'ok' | 'hidden' | 'missing';
  order: Array<{ label: string; selector: string; indicator: boolean }>;
  /** Popups that covered the page, and how the scan got past them. */
  popups?: Array<{ label: string; closedWith: 'escape' | 'button' | 'forced' | null }>;
}

export interface PageInsight {
  url: string;
  title: string | null;
  readingOrder: string[] | null;
  keyboard: KeyboardSummary | null;
  reflow: { overflow: boolean; scrollWidth: number } | null;
}

export interface ReportPreviewAccess {
  level: 'preview';
  shownIssues: number;
  lockedIssues: number;
  findings: Array<{ ruleId: string; impact: Issue['impact']; description: string; instances: number }>;
}

export interface FullReport {
  scan: Scan;
  summary: ReportSummary;
  sharedComponents: SharedComponent[];
  pageSpecificIssues: PageIssue[];
  skippedPages?: SkippedPage[];
  /** Absent on reports from older servers. */
  conformance?: ConformanceReport;
  pageInsights?: PageInsight[];
  /** Present only when the report is the free version. */
  access?: ReportPreviewAccess;
}

// Socket events
export interface CrawlPageFoundEvent {
  scanId: string;
  url: string;
  title: string;
  depth: number;
  totalFound: number;
}

export interface ScanProgressEvent {
  scanId: string;
  scannedPages: number;
  totalPages: number;
  percentage: number;
}

export interface ScanPageCompleteEvent {
  scanId: string;
  url: string;
  issueCount: number;
}

export interface ScanCompleteEvent {
  scanId: string;
  summary: {
    totalPages: number;
    totalIssues: number;
    score: number;
  };
}
