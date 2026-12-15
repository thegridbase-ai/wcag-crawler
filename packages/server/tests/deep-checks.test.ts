import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { chromium, type Browser } from 'playwright';
import { runDeepChecks } from '../src/checks/deep-checks.js';

const here = dirname(fileURLToPath(import.meta.url));
const fixture = (name: string) => readFileSync(join(here, 'fixtures/pages', name), 'utf-8');

let browser: Browser;
beforeAll(async () => { browser = await chromium.launch(); });
afterAll(async () => { await browser?.close(); });

async function check(name: string, version: '2.1' | '2.2' = '2.2') {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  try {
    await page.setContent(fixture(name));
    return await runDeepChecks(page, { target: { version, level: 'AA' }, readingOrder: true });
  } finally {
    await page.close();
  }
}

describe('deep checks', () => {
  it('finds the failures axe-core misses on a broken page', async () => {
    const result = await check('bad.html');
    const rules = new Set(result.findings.map(f => f.ruleId));
    for (const rule of ['ap-focus-not-visible', 'ap-focus-obscured', 'ap-not-keyboard-operable', 'ap-reflow',
      'ap-text-spacing-clipped', 'ap-autocomplete-missing', 'ap-field-border-contrast']) {
      expect(rules, rule).toContain(rule);
    }
    expect(result.reviews.map(r => r.ruleId)).toContain('ap-removed-from-tab-order');
    expect(result.keyboard).toMatchObject({ completed: true, trap: false, skipLink: 'missing' });
    expect(result.readingOrder).toContain('heading, Hello, level 1');
  }, 60000);

  it('reports nothing on an accessible page', async () => {
    const result = await check('good.html');
    expect(result.findings).toEqual([]);
    expect(result.reviews).toEqual([]);
    expect(result.keyboard?.skipLink).toBe('ok');
  }, 60000);

  it('detects a keyboard trap', async () => {
    const result = await check('trap.html');
    expect(result.findings.map(f => f.ruleId)).toEqual(['ap-keyboard-trap']);
    expect(result.keyboard?.trap).toBe(true);
  }, 60000);

  it('accepts focus shown on the label of a visually hidden radio, but not a silent one', async () => {
    const result = await check('segmented.html');
    expect(result.findings).toHaveLength(1);
    expect(result.findings[0].target.selector).toContain('fieldset:nth-of-type(2)');
  }, 60000);

  it('judges focus after smooth scrolling and transitions, not halfway through', async () => {
    const result = await check('smooth-scroll.html');
    expect(result.findings).toEqual([]);
    expect(result.keyboard).toMatchObject({ completed: true, skipLink: 'ok', stops: 4 });
  }, 60000);

  it('keeps its own marker attribute out of the reported HTML', async () => {
    const result = await check('bad.html');
    const reported = [...result.findings.map(f => f.target), ...result.reviews.flatMap(r => r.samples)];
    expect(reported.length).toBeGreaterThan(0);
    expect(reported.filter(t => t.html.includes('data-ap-k'))).toEqual([]);
  }, 60000);

  it('only reports criteria in the selected version', async () => {
    const result = await check('bad.html', '2.1');
    expect(result.findings.map(f => f.ruleId)).not.toContain('ap-focus-obscured'); // 2.4.11 is new in 2.2
  }, 60000);
});
