import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import express, { type Express } from 'express';
import request from 'supertest';
import type { Server as SocketServer } from 'socket.io';
import type { ScanConfig } from '../src/models/scan.model.js';

process.env.DATABASE_PATH = ':memory:';

const { getDatabase, initializeDatabase } = await import('../src/db/database.js');
const { createOptionalAuthMiddleware } = await import('../src/auth/middleware.js');
const { createScanRoutes } = await import('../src/routes/scan.routes.js');
const { createReportRoutes } = await import('../src/routes/report.routes.js');

const ADMIN_EMAIL = 'admin@example.com';
const ioStub = { to: () => ({ emit: () => {} }) } as unknown as SocketServer;
let runnerConfigs: ScanConfig[] = [];

function buildApp(): Express {
  const app = express();
  app.use(express.json());
  app.use(createOptionalAuthMiddleware({
    adminEmails: [ADMIN_EMAIL],
    verifier: {
      async verify(token) {
        const email = token === 'admin-token' ? ADMIN_EMAIL : 'user@example.com';
        return { sub: `${token}-sub`, email, emailVerified: true, name: null, pictureUrl: null };
      },
    },
  }));
  app.use('/api/scans', createScanRoutes(ioStub, {
    runner: async (_id, _url, config) => { runnerConfigs.push(config); },
    publicUrlChecker: async () => true,
    scanCreateRateLimiter: (_req, _res, next) => next(),
  }));
  app.use('/api/reports', createReportRoutes());
  return app;
}

const RULES: Array<[rule: string, impact: string]> = [
  ['color-contrast', 'serious'],
  ['color-contrast', 'serious'],
  ['image-alt', 'critical'],
  ['link-name', 'serious'],
  ['region', 'moderate'],
];

function seedReport(ownerSub: string) {
  const db = getDatabase();
  db.prepare("INSERT INTO users (google_sub, email) VALUES (?, 'owner@example.com')").run(ownerSub);
  db.prepare(
    "INSERT INTO scans (id, root_url, status, config, owner_google_sub, total_pages) VALUES ('scan_1', 'https://example.com', 'complete', ?, ?, 1)",
  ).run(JSON.stringify({ maxPages: 10, maxDepth: 2, wcagVersion: '2.1', wcagLevel: 'AA' }), ownerSub);
  db.prepare("INSERT INTO pages (id, scan_id, url, title, status) VALUES ('pg_1', 'scan_1', 'https://example.com/', 'Home', 'complete')").run();
  RULES.forEach(([rule, impact], index) => {
    db.prepare(
      `INSERT INTO issues (id, page_id, scan_id, axe_rule_id, impact, description, help_url, wcag_tags, target_selector, html_snippet, failure_summary)
       VALUES (?, 'pg_1', 'scan_1', ?, ?, ?, '', '["wcag143"]', ?, ?, ?)`,
    ).run(`iss_${index}`, rule, impact, `About ${rule}`, `#target-${index}`, `<b>snippet-${index}</b>`, `summary-${index}`);
  });
}

const get = (path: string, token: string, viewAs?: string) => {
  const call = request(buildApp()).get(path).set('Authorization', `Bearer ${token}`);
  return viewAs ? call.set('X-View-As', viewAs) : call;
};

beforeAll(() => initializeDatabase());
beforeEach(() => {
  runnerConfigs = [];
  getDatabase().exec('DELETE FROM issues; DELETE FROM pages; DELETE FROM scans; DELETE FROM users');
});

describe('admin sees a report as a free visitor', () => {
  it('keeps the counts and three findings, and removes every other detail', async () => {
    seedReport('admin-token-sub');
    const { status, body } = await get('/api/reports/scan_1', 'admin-token', 'visitor');
    expect(status).toBe(200);
    expect(body.summary.totalIssuesDeduplicated).toBe(5);
    expect(body.access).toMatchObject({ level: 'preview', shownIssues: 3, lockedIssues: 2 });
    expect(body.access.findings).toEqual([
      { ruleId: 'image-alt', impact: 'critical', description: 'About image-alt', instances: 1 },
      { ruleId: 'color-contrast', impact: 'serious', description: 'About color-contrast', instances: 2 },
      { ruleId: 'link-name', impact: 'serious', description: 'About link-name', instances: 1 },
      { ruleId: 'region', impact: 'moderate', description: 'About region', instances: 1 },
    ]);

    const text = JSON.stringify(body);
    for (const shown of [0, 2, 3]) expect(text).toContain(`#target-${shown}`);
    for (const locked of [1, 4]) {
      expect(text).not.toContain(`#target-${locked}`);
      expect(text).not.toContain(`snippet-${locked}`);
      expect(text).not.toContain(`summary-${locked}`);
    }
    expect(body.pageInsights).toEqual([]);
  });

  it.each(['export?format=html', 'export?format=json', 'export?format=vpat', 'fix-report'])('locks the %s download', async path => {
    seedReport('admin-token-sub');
    const { status, body, text } = await get(`/api/reports/scan_1/${path}`, 'admin-token', 'visitor');
    expect(status).toBe(402);
    expect(body.code).toBe('full_report_required');
    expect(text).not.toContain('#target-');
  });
});

describe('everyone else keeps the full report', () => {
  it.each([
    ['admin without a view', 'admin-token', undefined],
    ['admin as a buyer', 'admin-token', 'buyer-25'],
    ['admin with an unknown view', 'admin-token', 'buyer-7'],
    ['a signed-in user who sends the header', 'user-token', 'visitor'],
  ])('%s', async (_name, token, viewAs) => {
    seedReport(`${token}-sub`);
    const { body } = await get('/api/reports/scan_1', token, viewAs);
    expect(body.access).toBeUndefined();
    expect(body.pageSpecificIssues[0].issues).toHaveLength(5);
    expect((await get('/api/reports/scan_1/fix-report', token, viewAs)).status).toBe(200);
  });
});

describe('scan limits follow the view', () => {
  it.each([
    ['admin-token', undefined, 500],
    ['admin-token', 'visitor', 10],
    ['admin-token', 'buyer-25', 25],
    ['admin-token', 'buyer-100', 100],
    ['admin-token', 'buyer-500', 500],
    ['user-token', 'buyer-500', 50],
  ])('%s viewing as %s tests up to %i pages', async (token, viewAs, maxPages) => {
    const call = request(buildApp()).post('/api/scans').set('Authorization', `Bearer ${token}`);
    if (viewAs) call.set('X-View-As', viewAs);
    const { status } = await call.send({ url: 'https://example.com', config: { maxPages: 500 } });
    expect(status).toBe(201);
    expect(runnerConfigs[0].maxPages).toBe(maxPages);
  });
});
