import type { ScanEventSink } from '../../server/src/services/scan-events.js';

type Payload = Record<string, unknown>;

/**
 * Turns scan pipeline events into plain progress lines (one per event worth
 * reporting, no cursor tricks, so CI logs stay readable).
 */
export function createProgressSink(rootUrl: string, writeLine: (line: string) => void): ScanEventSink {
  const origin = new URL(rootUrl).origin;
  const label = (url: unknown): string => {
    const text = String(url ?? '');
    return text.startsWith(origin) ? text.slice(origin.length) || '/' : text;
  };

  let found = 0;
  let done = 0;
  const step = () => `[${++done}/${found}]`;

  const handlers: Record<string, (payload: Payload) => void> = {
    'scan:status': ({ status }) => {
      if (status === 'crawling') writeLine(`Crawling ${rootUrl}`);
      if (status === 'scanning') writeLine(`Testing ${found} page${found === 1 ? '' : 's'}`);
      if (status === 'analyzing') writeLine('Grouping shared components and duplicate pages');
    },
    'crawl:page:found': () => {
      found++;
    },
    'crawl:page:skipped': ({ url, reason }) => {
      writeLine(`  skipped ${label(url)} (${String(reason)})`);
    },
    'scan:auth': ({ message }) => {
      writeLine(`  ${String(message)}`);
    },
    'scan:page:complete': ({ url, issueCount }) => {
      const count = Number(issueCount);
      writeLine(`  ${step()} ${label(url)}  ${count} issue${count === 1 ? '' : 's'}`);
    },
    'scan:page:skipped': ({ url, reason }) => {
      writeLine(`  ${step()} ${label(url)}  skipped (${String(reason)})`);
    },
    'scan:page:error': ({ url, error }) => {
      writeLine(`  ${step()} ${label(url)}  error: ${String(error)}`);
    },
  };

  const emitter = {
    emit(event: string, payload: Payload) {
      handlers[event]?.(payload);
      return true;
    },
  };
  return { to: () => emitter };
}
