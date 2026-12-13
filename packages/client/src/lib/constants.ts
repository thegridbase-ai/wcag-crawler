export const SEVERITY_COLORS = {
  critical: {
    bg: 'bg-critical/10',
    text: 'text-critical',
    border: 'border-critical/20',
    hex: '#dc2626',
  },
  serious: {
    bg: 'bg-serious/10',
    text: 'text-serious',
    border: 'border-serious/20',
    hex: '#ea580c',
  },
  moderate: {
    bg: 'bg-moderate/10',
    text: 'text-moderate',
    border: 'border-moderate/20',
    hex: '#ca8a04',
  },
  minor: {
    bg: 'bg-minor/10',
    text: 'text-minor',
    border: 'border-minor/20',
    hex: '#2563eb',
  },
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
  fail: { symbol: '✕', label: 'Fails', long: 'Failures found', text: 'text-status-fail', bg: 'bg-status-fail', soft: 'bg-status-fail/15', ring: 'ring-status-fail/50' },
  review: { symbol: '!', label: 'Needs review', long: 'Flagged for review', text: 'text-status-review', bg: 'bg-status-review', soft: 'bg-status-review/15', ring: 'ring-status-review/50' },
  pass: { symbol: '✓', label: 'No automated failures', long: 'Passed automated checks', text: 'text-status-pass', bg: 'bg-status-pass', soft: 'bg-status-pass/15', ring: 'ring-status-pass/50' },
  manual: { symbol: '•', label: 'Manual test', long: 'Needs a person', text: 'text-status-manual', bg: 'bg-status-manual', soft: 'bg-status-manual/15', ring: 'ring-status-manual/50' },
  na: { symbol: '–', label: 'Not applicable', long: 'Not applicable', text: 'text-status-na', bg: 'bg-status-na', soft: 'bg-status-na/15', ring: 'ring-status-na/50' },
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
