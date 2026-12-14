import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FullReport } from '../../server/src/services/report.service.js';
import { runCli } from '../src/run.js';

// A three-page site with known failures: a shared header button with no
// name, an image with no alt, low-contrast text and an unlabeled input.
const header = `<header><nav><a href="/">Home</a> <a href="/about">About</a> <a href="/contact">Contact</a></nav>
  <button><svg width="16" height="16" aria-hidden="true"></svg></button></header>`;

const page = (title: string, body: string) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>${title}</title></head><body>${header}<main><h1>${title}</h1>${body}</main></body></html>`;

const pages: Record<string, string> = {
  '/': page('Home', '<p>Welcome.</p><img src="/logo.png" width="40" height="40">'),
  '/about': page('About', '<p style="color:#bbb;background:#fff">We test things.</p>'),
  '/contact': page('Contact', '<form><input type="text" name="email"><button type="submit">Send</button></form>'),
};

let server: Server;
let baseUrl: string;
let outDir: string;

beforeAll(async () => {
  server = createServer((req, res) => {
    const body = pages[req.url ?? ''];
    if (!body) {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(body);
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
  outDir = await mkdtemp(join(tmpdir(), 'accesspulse-cli-'));
});

afterAll(async () => {
  await new Promise<void>(resolve => server.close(() => resolve()));
  await rm(outDir, { recursive: true, force: true });
});

describe('accesspulse CLI end to end', () => {
  it('scans a local site, writes every report format and fails on failing criteria', async () => {
    const stdout: string[] = [];
    const stderr: string[] = [];
    const github = {
      GITHUB_ACTIONS: 'true',
      GITHUB_OUTPUT: join(outDir, 'github-output'),
      GITHUB_STEP_SUMMARY: join(outDir, 'github-summary.md'),
    };
    const code = await runCli(
      [baseUrl, '--out', join(outDir, 'reports'), '--format', 'html,json,md,vpat', '--fail-on-criteria'],
      { stdout: text => stdout.push(text), stderr: text => stderr.push(text) },
      github,
    );

    expect(stderr.join('\n')).toContain('Testing 3 pages');
    expect(code).toBe(1);

    const reportDir = join(outDir, 'reports');
    expect((await readdir(reportDir)).sort()).toEqual(['acr-draft.html', 'fix-report.md', 'report.html', 'report.json']);
    const report = JSON.parse(await readFile(join(reportDir, 'report.json'), 'utf-8')) as FullReport;

    expect(report.conformance.pagesTested).toBe(3);
    const failing = report.conformance.criteria.filter(c => c.status === 'fail').map(c => c.id);
    expect(failing).toEqual(expect.arrayContaining(['1.1.1', '1.4.3', '4.1.2']));
    expect(report.conformance.verdict).toBe('fails');
    // The nameless header button repeats on every page and is reported once.
    expect(report.sharedComponents.length).toBeGreaterThan(0);

    const summary = stdout.join('\n');
    expect(summary).toContain('Pages tested  3');
    expect(summary).toContain('Result: failed');
    expect(summary).toContain(join(reportDir, 'report.json').replace(`${process.cwd()}/`, ''));
    expect(summary).toContain('::warning title=WCAG 1.1.1 Non-text Content::');
    expect(summary).toContain('::error title=AccessPulse::Accessibility check failed:');

    expect(await readFile(join(reportDir, 'acr-draft.html'), 'utf-8')).toContain('Accessibility Conformance Report (draft)');
    const outputs = await readFile(github.GITHUB_OUTPUT, 'utf-8');
    expect(outputs).toMatch(/^failing-criteria=.*1\.1\.1/m);
    expect(outputs).toContain(`report-dir=${reportDir}\n`);
    expect(await readFile(github.GITHUB_STEP_SUMMARY, 'utf-8')).toContain('### Failing success criteria');
  }, 180_000);

  it('exits 2 with a clear message when nothing can be crawled', async () => {
    const stderr: string[] = [];
    const code = await runCli(
      [`${baseUrl}missing`, '--out', outDir, '--quiet'],
      { stdout: () => {}, stderr: text => stderr.push(text) },
      {},
    );
    expect(code).toBe(2);
    expect(stderr.join('\n')).toContain('No auditable pages found');
  }, 120_000);
});
