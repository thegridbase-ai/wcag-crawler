import { createServer, type Server } from 'http';
import type { AddressInfo } from 'net';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ScanConfig } from '../src/models/scan.model.js';

const records = vi.hoisted(() => ({ pages: [] as Array<{ id: string; url: string; status: string; reason?: string }>, treatAsPublic: false }));

vi.mock('../src/models/page.model.js', () => ({
  PageModel: {
    create: (_scanId: string, url: string) => {
      const page = { id: `pg_${records.pages.length}`, url, status: 'pending' };
      records.pages.push(page);
      return page;
    },
    updateStatus: (id: string, status: string, meta?: { skip_reason?: string }) => {
      Object.assign(records.pages.find(p => p.id === id)!, { status, reason: meta?.skip_reason });
    },
  },
}));
vi.mock('../src/utils/url.utils.js', async importOriginal => {
  const original = await importOriginal<typeof import('../src/utils/url.utils.js')>();
  return { ...original, isLocalhostUrl: (url: string) => !records.treatAsPublic && original.isLocalhostUrl(url) };
});

const { CrawlerService } = await import('../src/services/crawler.service.js');

const config = {
  maxPages: 10, maxDepth: 2, concurrency: 1, delay: 0, excludePatterns: [], waitForSelector: null,
  respectRobotsTxt: true, viewport: { width: 1280, height: 720 }, authentication: null, entitlementTier: 'admin',
} as unknown as ScanConfig;

let server: Server;
let port: number;

// Chromium resolves every *.localhost name to this machine, so one server can play several sites.
beforeAll(async () => {
  server = createServer((req, res) => {
    const host = (req.headers.host ?? '').split(':')[0];
    const redirect = (to: string) => res.writeHead(302, { Location: to }).end();
    const html = (links: string[]) => res.writeHead(200, { 'Content-Type': 'text/html' })
      .end(`<!doctype html><html lang="en"><title>${host}${req.url}</title><p>A page with enough text to be a page.</p>${links.map(l => `<a href="${l}">${l}</a>`).join(' ')}</html>`);
    if (req.url === '/robots.txt') return void res.writeHead(200, { 'Content-Type': 'text/plain' }).end('User-agent: *\nDisallow: /private');
    if (host === 'city.localhost') return void redirect(`http://www.city.localhost:${port}${req.url}`);
    if (host === 'moved.localhost') return void redirect(`http://jobs.localhost:${port}/`);
    if (host === 'www.city.localhost' && req.url === '/careers') return void redirect(`http://jobs.localhost:${port}/`);
    if (host === 'www.city.localhost' && req.url === '/') return void html(['/about', '/careers', '/private/draft']);
    html([]);
  });
  await new Promise<void>(resolve => server.listen(0, resolve));
  port = (server.address() as AddressInfo).port;
});
afterAll(() => new Promise<void>(resolve => server.close(() => resolve())));
beforeEach(() => { records.pages.length = 0; records.treatAsPublic = false; });

async function crawl(url: string, overrides: Partial<ScanConfig> = {}) {
  const crawler = new CrawlerService();
  await crawler.initialize({ to: () => ({ emit: () => true }) } as never);
  try {
    await crawler.crawl('scan_test', url, { ...config, ...overrides });
  } finally {
    await crawler.close();
  }
  return Object.fromEntries(records.pages.map(p => [new URL(p.url).pathname, p.reason ?? p.status]));
}

describe('crawler site boundaries', () => {
  it('follows links after the start address redirects to its www host', async () => {
    const pages = await crawl(`http://city.localhost:${port}/`);
    expect(pages).toMatchObject({ '/': 'pending', '/about': 'pending' });
  }, 60000);

  it('skips a link that redirects to another site', async () => {
    const pages = await crawl(`http://www.city.localhost:${port}/`);
    expect(pages['/careers']).toBe('offsite:jobs.localhost');
  }, 60000);

  it('skips a start address that redirects to another site', async () => {
    expect(await crawl(`http://moved.localhost:${port}/`)).toEqual({ '/': 'offsite:jobs.localhost' });
  }, 60000);

  it('leaves out paths that robots.txt disallows', async () => {
    records.treatAsPublic = true;
    const pages = await crawl(`http://www.city.localhost:${port}/`);
    expect(pages).toMatchObject({ '/about': 'pending', '/private/draft': 'robots' });
  }, 60000);

  it('ignores robots.txt when asked to, and on a local address', async () => {
    expect((await crawl(`http://www.city.localhost:${port}/`))['/private/draft']).toBe('pending');
    records.pages.length = 0;
    records.treatAsPublic = true;
    expect((await crawl(`http://www.city.localhost:${port}/`, { respectRobotsTxt: false }))['/private/draft']).toBe('pending');
  }, 60000);
});
