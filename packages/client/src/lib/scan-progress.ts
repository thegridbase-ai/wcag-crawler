import type { PageSummary, Scan } from '../types';

export type ScanStatus = Scan['status'];

const PAGE_RANK: Record<PageSummary['status'], number> = { pending: 0, scanning: 1, complete: 2, error: 2, skipped: 2 };
const STATUS_RANK: Record<ScanStatus, number> = { pending: 0, crawling: 1, scanning: 2, analyzing: 3, complete: 4, failed: 4 };

/** A server snapshot can be older than the live events, so a scan never moves backwards. */
export function laterStatus(current: ScanStatus | null, next: ScanStatus): ScanStatus {
  return current && STATUS_RANK[current] > STATUS_RANK[next] ? current : next;
}

/** Combine the server's page list with what live events already reported. */
export function mergePages(current: PageSummary[], snapshot: PageSummary[]): PageSummary[] {
  const incoming = new Map(snapshot.map(page => [page.url, page]));
  const merged = current.map(page => {
    const next = incoming.get(page.url);
    incoming.delete(page.url);
    if (!next || PAGE_RANK[next.status] < PAGE_RANK[page.status]) return page;
    return { ...next, issueCount: Math.max(next.issueCount, page.issueCount) };
  });
  return [...merged, ...incoming.values()];
}

export interface ScanProgress {
  /** Pages that will be tested; skipped ones are left out. */
  testable: number;
  done: number;
  issues: number;
  percentage: number;
  currentUrl: string | null;
}

export function progressOf(pages: PageSummary[]): ScanProgress {
  const testable = pages.filter(page => page.status !== 'skipped');
  const done = testable.filter(page => page.status === 'complete' || page.status === 'error').length;
  return {
    testable: testable.length,
    done,
    issues: testable.reduce((sum, page) => sum + page.issueCount, 0),
    percentage: testable.length === 0 ? 0 : Math.round((done / testable.length) * 100),
    currentUrl: testable.find(page => page.status === 'scanning')?.url ?? null,
  };
}

/** Keep the moving part of the list on top: the newest find, then the page under test. */
export function orderPages(pages: PageSummary[], status: ScanStatus | null): PageSummary[] {
  const testable = pages.filter(page => page.status !== 'skipped');
  if (status !== 'scanning') return testable.reverse();
  const inState = (...states: PageSummary['status'][]) => testable.filter(page => states.includes(page.status));
  return [...inState('scanning'), ...inState('pending'), ...inState('complete', 'error')];
}

/** Rough time left from the pace so far; null until two pages have been timed. */
export function minutesLeft(elapsedMs: number, pagesTimed: number, pagesLeft: number): number | null {
  if (pagesTimed < 2 || pagesLeft <= 0) return null;
  return Math.max(1, Math.round((elapsedMs / pagesTimed) * pagesLeft / 60000));
}

export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, '0');
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`;
}

export function hostOf(url: string | null): string {
  if (!url) return 'the site';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function pathOf(url: string): string {
  try {
    const { pathname, search } = new URL(url);
    return pathname + search;
  } catch {
    return url;
  }
}
