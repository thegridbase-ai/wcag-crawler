import { describe, expect, it } from 'vitest';
import type { PageSummary } from '../types';
import { formatElapsed, laterStatus, mergePages, minutesLeft, orderPages, progressOf } from './scan-progress';
import { groupSkipReasons } from './skip-reason';

const page = (url: string, status: PageSummary['status'], issueCount = 0, skipReason?: string): PageSummary => ({
  id: url, url, title: null, status, issueCount, skipReason,
});

describe('scan progress', () => {
  it('never moves a page or a scan backwards when the snapshot is stale', () => {
    const merged = mergePages([page('a', 'complete', 4), page('b', 'scanning')], [page('a', 'scanning'), page('b', 'pending')]);
    expect(merged.map(p => [p.status, p.issueCount])).toEqual([['complete', 4], ['scanning', 0]]);
    expect(laterStatus('scanning', 'crawling')).toBe('scanning');
    expect(laterStatus('crawling', 'failed')).toBe('failed');
    expect(laterStatus(null, 'crawling')).toBe('crawling');
  });

  it('fills in pages whose live events were missed', () => {
    const merged = mergePages([page('a', 'pending')], [page('a', 'complete', 2), page('b', 'pending')]);
    expect(merged.map(p => p.url)).toEqual(['a', 'b']);
    expect(merged[0].status).toBe('complete');
  });

  it('counts only pages that can be tested', () => {
    const pages = [page('a', 'complete', 3), page('b', 'error'), page('c', 'scanning'), page('d', 'pending'), page('e', 'skipped', 0, 'robots')];
    expect(progressOf(pages)).toEqual({ testable: 4, done: 2, issues: 3, percentage: 50, currentUrl: 'c' });
    expect(progressOf([]).percentage).toBe(0);
  });

  it('puts the newest find first while crawling and the page under test first while checking', () => {
    const pages = [page('a', 'complete'), page('b', 'scanning'), page('c', 'pending'), page('d', 'skipped')];
    expect(orderPages(pages, 'crawling').map(p => p.url)).toEqual(['c', 'b', 'a']);
    expect(orderPages(pages, 'scanning').map(p => p.url)).toEqual(['b', 'c', 'a']);
    expect(pages[0].url).toBe('a');
  });

  it('estimates the time left only once the pace is known', () => {
    expect(minutesLeft(60000, 1, 10)).toBeNull();
    expect(minutesLeft(60000, 2, 10)).toBe(5);
    expect(minutesLeft(5000, 5, 1)).toBe(1);
    expect(minutesLeft(60000, 5, 0)).toBeNull();
  });

  it('formats elapsed time', () => {
    expect(formatElapsed(-500)).toBe('0:00');
    expect(formatElapsed(84000)).toBe('1:24');
    expect(formatElapsed(3661000)).toBe('1:01:01');
  });

  it('groups skipped pages by plain reason', () => {
    const pages = [
      page('a', 'skipped', 0, 'offsite:x.com'), page('b', 'skipped', 0, 'offsite:y.com'),
      page('c', 'skipped', 0, 'http-404'), page('d', 'pending'),
    ];
    expect(groupSkipReasons(pages)).toEqual([{ label: 'Lead to another website', count: 2 }, { label: 'Page not found', count: 1 }]);
  });
});
