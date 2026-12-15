import { createServer, type Server } from 'http';
import type { AddressInfo } from 'net';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ScanConfig } from '../src/models/scan.model.js';
import type { Page } from '../src/models/page.model.js';

const records = vi.hoisted(() => ({
  pages: [] as Page[],
  statuses: {} as Record<string, string[]>,
  checked: [] as string[],
}));

vi.mock('../src/models/page.model.js', () => ({
  PageModel: {
    findByScanId: () => records.pages,
    updateStatus: (id: string, status: string) => { (records.statuses[id] ??= []).push(status); },
    updateIssueCounts: () => {},
    updateRegionsFingerprint: () => {},
  },
}));
vi.mock('../src/models/issue.model.js', () => ({ IssueModel: { createMany: () => {} } }));
vi.mock('../src/models/page-check.model.js', () => ({
  PageCheckModel: { upsert: (pageId: string) => { records.checked.push(pageId); } },
}));

const { ScannerService } = await import('../src/services/scanner.service.js');

const config = {
  maxPages: 10, maxDepth: 2, concurrency: 1, delay: 0, excludePatterns: [], waitForSelector: null,
  respectRobotsTxt: true, viewport: { width: 1280, height: 720 }, authentication: null, entitlementTier: 'admin',
  deepChecks: false, wcagVersion: '2.1', wcagLevel: 'AA',
} as unknown as ScanConfig;

let server: Server;
let origin: string;
let flakyFailures = 0;
const events: Array<{ name: string; url?: string }> = [];

beforeAll(async () => {
  server = createServer((req, res) => {
    if (req.url === '/broken') return void req.socket.destroy();
    if (req.url === '/flaky' && flakyFailures > 0) {
      flakyFailures--;
      return void req.socket.destroy();
    }
    res.writeHead(200, { 'Content-Type': 'text/html' })
      .end('<!doctype html><html lang="en"><title>Page</title><main><h1>Page</h1></main></html>');
  });
  await new Promise<void>(resolve => server.listen(0, resolve));
  origin = `http://localhost:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>(resolve => server.close(() => resolve())));
beforeEach(() => { records.statuses = {}; records.checked = []; events.length = 0; flakyFailures = 1; });

async function scan(paths: string[]) {
  const scanner = new ScannerService();
  const io = { to: () => ({ emit: (name: string, payload: { url?: string }) => events.push({ name, url: payload.url }) }) };
  records.pages = paths.map(path => ({ id: path, url: origin + path, status: 'pending' }) as Page);
  await scanner.initialize(io as never);
  try {
    await scanner.scanPages('scan_test', config);
  } finally {
    await scanner.close();
  }
}

describe('failed pages', () => {
  it('tries a failed page again and keeps its result', async () => {
    await scan(['/flaky', '/ok']);
    expect(records.statuses['/flaky'].at(-1)).toBe('complete');
    expect(records.statuses['/ok'].at(-1)).toBe('complete');
    expect(records.checked).toEqual(['/flaky', '/ok']);
    expect(events.some(event => event.name === 'scan:page:error')).toBe(false);
  }, 60000);

  it('reports a page once when the second try fails too, then goes on', async () => {
    await scan(['/broken', '/ok']);
    expect(records.statuses['/broken']).toEqual(['scanning', 'scanning', 'error']);
    expect(records.statuses['/ok'].at(-1)).toBe('complete');
    expect(events.filter(event => event.name === 'scan:page:error')).toHaveLength(1);
  }, 60000);
});
