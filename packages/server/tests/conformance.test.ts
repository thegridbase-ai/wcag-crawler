import { describe, it, expect } from 'vitest';
import { buildConformance, vpatTermFor } from '../src/standards/conformance.js';
import type { PageCheckData, PageCheckRow } from '../src/models/page-check.model.js';
import type { PageInventory } from '../src/checks/page-probes.js';

function inventory(overrides: Partial<PageInventory> = {}): PageInventory {
  return {
    title: 'Home', lang: 'en', videos: 0, audios: 0, mediaEmbeds: 0, autoplayMedia: 0, liveMediaHints: 0,
    formControls: 0, passwordFields: 0, captcha: false, longAnimations: 0, carousels: 0, marquees: 0,
    metaRefresh: false, searchForm: false, sitemapLink: false, navLinks: ['home', 'about', 'contact'],
    helpItems: [], landmarks: ['header', 'nav', 'main'], headings: 3, ...overrides,
  };
}

function row(pageId: string, data: Partial<PageCheckData> = {}): PageCheckRow {
  return {
    page_id: pageId,
    scan_id: 'scan_1',
    data: {
      ran: ['axe', 'inventory', 'keyboard', 'reflow', 'text-spacing', 'autocomplete', 'field-contrast'],
      axePassed: ['1.1.1', '3.1.1', '4.1.2'],
      axeInapplicable: [],
      reviews: [],
      inventory: inventory(),
      keyboard: null,
      reflow: null,
      readingOrder: null,
      ...data,
    },
  };
}

const pages = [
  { id: 'p1', url: 'https://site.test/', title: 'Home' },
  { id: 'p2', url: 'https://site.test/about', title: 'About' },
];

describe('buildConformance', () => {
  it('marks failures, passes, manual and not-applicable criteria honestly', () => {
    const report = buildConformance(
      { version: '2.1', level: 'AA' },
      pages,
      [{ page_id: 'p1', axe_rule_id: 'ap-focus-not-visible', help: 'Focus', help_url: '', impact: 'serious', wcag_tags: ['wcag247'] }],
      [row('p1'), row('p2', { inventory: inventory({ title: 'About' }) })],
    );
    const byId = Object.fromEntries(report.criteria.map(c => [c.id, c]));
    expect(byId['2.4.7'].status).toBe('fail');
    expect(byId['2.4.7'].failures[0]).toMatchObject({ ruleId: 'ap-focus-not-visible', instances: 1, pages: 1 });
    expect(byId['3.1.1'].status).toBe('pass');
    expect(byId['3.1.1'].note).toBeNull(); // fully automatable
    expect(byId['1.1.1'].status).toBe('pass');
    expect(byId['1.1.1'].note).toMatch(/confirm it manually/);
    expect(byId['1.2.2'].status).toBe('na');
    expect(byId['3.3.1'].status).toBe('na');
    expect(byId['1.3.3'].status).toBe('manual');
    expect(byId['4.1.1'].status).toBe('pass');
    expect(report.verdict).toBe('fails');
    expect(report.counts.fail).toBe(1);
  });

  it('says the result is incomplete when pages could not be tested', () => {
    const target = { version: '2.1', level: 'AA' } as const;
    const partial = buildConformance(target, pages, [], [row('p1'), row('p2')], 5);
    expect(partial.pagesFailed).toBe(5);
    expect(partial.verdictText).toContain('5 of 7 pages could not be tested, so this result is incomplete.');
    expect(buildConformance(target, pages, [], [row('p1'), row('p2')]).verdictText).not.toContain('incomplete');
    expect(buildConformance(target, [], [], [], 5).verdictText).toMatch(/^No pages were tested/);
  });

  it('keeps form criteria in scope when fields exist', () => {
    const report = buildConformance({ version: '2.1', level: 'AA' }, pages,
      [], [row('p1', { inventory: inventory({ formControls: 3 }) }), row('p2')]);
    const c331 = report.criteria.find(c => c.id === '3.3.1')!;
    expect(c331.status).toBe('manual');
  });

  it('turns axe needs-review results and cross-page findings into review items', () => {
    const report = buildConformance(
      { version: '2.2', level: 'AA' },
      pages,
      [],
      [
        row('p1', { reviews: [{ source: 'axe', ruleId: 'color-contrast', criteria: ['1.4.3'], message: 'Check contrast', count: 4, samples: [] }] }),
        row('p2', { inventory: inventory({ title: 'Home', navLinks: ['about', 'home', 'contact'] }) }),
      ],
    );
    const byId = Object.fromEntries(report.criteria.map(c => [c.id, c]));
    expect(byId['1.4.3'].status).toBe('review');
    expect(byId['2.4.2'].reviews[0].ruleId).toBe('ap-duplicate-title');
    expect(byId['3.2.3'].status).toBe('review');
    expect(byId['2.4.5'].status).toBe('review');
    expect(byId['4.1.1']).toBeUndefined();
    expect(report.verdict).toBe('no-automated-failures');
  });

  it('maps statuses to draft VPAT terms without overclaiming', () => {
    const report = buildConformance({ version: '2.1', level: 'AA' }, pages,
      [{ page_id: 'p1', axe_rule_id: 'image-alt', help: 'Images need alt', help_url: '', impact: 'critical', wcag_tags: ['wcag2a', 'wcag111'] }],
      [row('p1'), row('p2')]);
    const byId = Object.fromEntries(report.criteria.map(c => [c.id, c]));
    expect(vpatTermFor(byId['1.1.1'], 2)).toBe('Partially Supports');
    expect(vpatTermFor(byId['3.1.1'], 2)).toBe('Supports');
    expect(vpatTermFor(byId['4.1.2'], 2)).toBe('Not Evaluated');
    expect(vpatTermFor(byId['1.2.2'], 2)).toBe('Not Applicable');
  });
});
