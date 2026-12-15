import type { PageSummary } from '../types';

/** Short label for one skipped page, as shown in the report. */
export function skipReasonLabel(reason?: string | null): string {
  if (!reason) return 'Skipped';
  if (reason === 'auth-gated') return 'Auth required';
  if (reason === 'non-html') return 'Non-HTML';
  if (reason === 'error-signature') return 'Error page';
  if (reason === 'robots') return 'Blocked by robots.txt';
  if (reason.startsWith('offsite:')) return `Redirects to ${reason.slice(8)}`;
  if (reason.startsWith('http-')) return `HTTP ${reason.slice(5)}`;
  return reason;
}

function skipExplanation(reason?: string | null): string {
  if (!reason) return 'Could not be tested';
  if (reason === 'auth-gated') return 'Need a sign-in';
  if (reason === 'non-html') return 'Not web pages (PDF, image or other file)';
  if (reason === 'error-signature') return 'Show an error page';
  if (reason === 'robots') return 'The site asks scanners to stay out (robots.txt)';
  if (reason.startsWith('offsite:')) return 'Lead to another website';
  if (reason === 'http-404' || reason === 'http-410') return 'Page not found';
  if (reason.startsWith('http-')) return `The site refused or failed (HTTP ${reason.slice(5)})`;
  return reason;
}

/** Skipped pages counted by plain-language reason, most common first. */
export function groupSkipReasons(pages: PageSummary[]): Array<{ label: string; count: number }> {
  const counts = new Map<string, number>();
  for (const page of pages) {
    if (page.status !== 'skipped') continue;
    const label = skipExplanation(page.skipReason);
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return [...counts].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
}
