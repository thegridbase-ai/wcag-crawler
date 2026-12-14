import { describe, expect, it } from 'vitest';
import { createProgressSink } from '../src/progress.js';

describe('createProgressSink', () => {
  it('prints phases and numbered pages relative to the start URL', () => {
    const lines: string[] = [];
    const sink = createProgressSink('http://localhost:4000/', line => lines.push(line));
    const emit = (event: string, payload: Record<string, unknown>) => sink.to('scan_1').emit(event, payload);

    emit('scan:status', { status: 'crawling' });
    emit('crawl:page:found', { url: 'http://localhost:4000/' });
    emit('crawl:page:found', { url: 'http://localhost:4000/about' });
    emit('crawl:page:skipped', { url: 'http://localhost:4000/old', reason: 'http-error' });
    emit('scan:status', { status: 'scanning' });
    emit('scan:page:complete', { url: 'http://localhost:4000/', issueCount: 1 });
    emit('scan:page:error', { url: 'http://localhost:4000/about', error: 'timeout' });
    emit('scan:progress', { scannedPages: 2, totalPages: 2 });
    emit('scan:status', { status: 'analyzing' });

    expect(lines).toEqual([
      'Crawling http://localhost:4000/',
      '  skipped /old (http-error)',
      'Testing 2 pages',
      '  [1/2] /  1 issue',
      '  [2/2] /about  error: timeout',
      'Grouping shared components and duplicate pages',
    ]);
  });

  it('keeps URLs from other origins whole', () => {
    const lines: string[] = [];
    const sink = createProgressSink('https://example.com', line => lines.push(line));
    sink.to('scan_1').emit('crawl:page:found', { url: 'https://example.com/' });
    sink.to('scan_1').emit('scan:page:complete', { url: 'https://www.example.com/', issueCount: 3 });
    expect(lines).toEqual(['  [1/1] https://www.example.com/  3 issues']);
  });
});
