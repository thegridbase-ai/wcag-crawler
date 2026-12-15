export const SEVERITY_COLORS = {
  critical: { tone: 'tone-urgent', dot: 'bg-dot-error', bar: 'bg-dot-error' },
  serious: { tone: 'tone-urgent', dot: 'bg-cat-orange', bar: 'bg-cat-orange' },
  moderate: { tone: 'tone-neutral', dot: 'bg-dot-warn', bar: 'bg-dot-warn' },
  minor: { tone: 'tone-info', dot: 'bg-cat-blue', bar: 'bg-cat-blue' },
} as const;

export const REGION_ICONS = {
  header: '🔝',
  nav: '🧭',
  footer: '🔻',
  aside: '📎',
  main: '📄',
  unknown: '❓',
} as const;

export const STATUS_LABELS = {
  pending: 'Pending',
  crawling: 'Crawling',
  scanning: 'Scanning',
  analyzing: 'Analyzing',
  complete: 'Complete',
  failed: 'Failed',
} as const;

export const VIEWPORT_PRESETS = [
  { label: 'Desktop', width: 1280, height: 720 },
  { label: 'Tablet', width: 768, height: 1024 },
  { label: 'Mobile', width: 375, height: 667 },
] as const;

export const WCAG_VERSIONS = [
  { value: '2.0' as const, label: '2.0', description: 'Original 2008 standard, still referenced by Section 508.' },
  { value: '2.1' as const, label: '2.1', description: 'Adds mobile, low-vision and cognitive criteria. Required by the ADA Title II rule.' },
  { value: '2.2' as const, label: '2.2', description: 'Latest (2023). Adds focus not obscured, target size, dragging, accessible authentication.' },
] as const;

export const WCAG_LEVELS = [
  { value: 'A' as const, label: 'A', description: 'Minimum level.' },
  { value: 'AA' as const, label: 'AA', description: 'The level laws and contracts usually require.' },
  { value: 'AAA' as const, label: 'AAA', description: 'Strictest; most AAA criteria need manual testing.' },
] as const;

export const STATUS_META = {
  fail: { symbol: '✕', label: 'Fails', long: 'Failures found', tone: 'tone-urgent', dot: 'bg-dot-error' },
  review: { symbol: '!', label: 'Needs review', long: 'Flagged for review', tone: 'tone-violet', dot: 'bg-dot-warn' },
  pass: { symbol: '✓', label: 'No automated failures', long: 'Passed automated checks', tone: 'tone-success', dot: 'bg-dot-ok' },
  manual: { symbol: '•', label: 'Manual test', long: 'Needs a person', tone: 'tone-info', dot: 'bg-cat-blue' },
  na: { symbol: '–', label: 'Not applicable', long: 'Not applicable', tone: 'tone-neutral', dot: 'bg-dot-off' },
} as const;

export const DEFAULT_SCAN_CONFIG = {
  maxPages: 10,
  maxDepth: 2,
  concurrency: 1,
  delay: 500,
  excludePatterns: [],
  waitForSelector: null,
  respectRobotsTxt: true,
  viewport: { width: 1280, height: 720 },
  authentication: null,
  wcagVersion: '2.1' as const,
  wcagLevel: 'AA' as const,
  deepChecks: true,
};

const REPOSITORY = 'https://github.com/thegridbase-ai/wcag-crawler';
const REPOSITORY_IS_PUBLIC = false;

/** Null while the repository is private, because its links would lead visitors to a 404. */
export const SOURCE_URL: string | null = REPOSITORY_IS_PUBLIC ? REPOSITORY : null;
