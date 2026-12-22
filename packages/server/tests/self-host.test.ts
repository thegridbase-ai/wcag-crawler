import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import type { AddressInfo } from 'net';
import { tmpdir } from 'os';
import { join } from 'path';
import cors from 'cors';
import express from 'express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createWebAppRoutes } from '../src/routes/web-app.routes.js';
import { createCorsOptions } from '../src/utils/cors.js';

describe('a self-hosted copy', () => {
  const folder = mkdtempSync(join(tmpdir(), 'web-app-'));
  let base = '';
  let close: () => void;

  beforeAll(async () => {
    writeFileSync(join(folder, 'index.html'), '<title>AccessPulse</title>');
    const app = express();
    app.use(cors(createCorsOptions(['https://app.example'])));
    app.post('/api/scans', (_req, res) => { res.json({ ok: true }); });
    app.use(createWebAppRoutes(folder));
    const server = app.listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    close = () => server.close();
  });
  afterAll(() => { close(); rmSync(folder, { recursive: true }); });

  const post = (origin?: string) => fetch(`${base}/api/scans`, { method: 'POST', headers: origin ? { origin } : {} });

  it('serves the web app on every page address but not for unknown API paths', async () => {
    for (const path of ['/', '/history', '/scans/abc/report']) {
      expect(await (await fetch(base + path)).text()).toContain('AccessPulse');
    }
    expect((await fetch(`${base}/api/unknown`)).status).toBe(404);
  });

  it('accepts its own address and the listed origins only', async () => {
    expect((await post(base)).status).toBe(200);
    expect((await post('https://app.example')).status).toBe(200);
    expect((await post()).status).toBe(200);
    expect((await post('https://evil.example')).status).toBe(500);
  });
});
