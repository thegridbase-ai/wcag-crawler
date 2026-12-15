import { describe, it, expect } from 'vitest';
import { axeTagsFor, criteriaInScope, resolveTarget } from '../src/standards/scope.js';
import { criterionFromTag, tagFromCriterion, WCAG_CRITERIA } from '../src/standards/wcag-criteria.js';

describe('WCAG scope', () => {
  it('maps version and level to axe tags', () => {
    expect(axeTagsFor({ version: '2.0', level: 'A' })).toEqual(['wcag2a']);
    expect(axeTagsFor({ version: '2.1', level: 'AA' })).toEqual(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']);
    expect(axeTagsFor({ version: '2.2', level: 'AAA' })).toHaveLength(9);
    expect(axeTagsFor({ version: '2.2', level: 'AA' })).toContain('wcag22aa');
  });

  it('counts the published number of criteria per version and level', () => {
    const count = (version: '2.0' | '2.1' | '2.2', level: 'A' | 'AA' | 'AAA') => criteriaInScope({ version, level }).length;
    expect(count('2.0', 'A')).toBe(25);
    expect(count('2.0', 'AA')).toBe(38);
    expect(count('2.1', 'AA')).toBe(50);
    expect(count('2.2', 'AA')).toBe(55); // 4.1.1 removed, 6 new A/AA criteria
    expect(count('2.2', 'AAA')).toBe(86);
  });

  it('drops 4.1.1 Parsing from 2.2 only', () => {
    const ids = (version: '2.1' | '2.2') => criteriaInScope({ version, level: 'A' }).map(c => c.id);
    expect(ids('2.1')).toContain('4.1.1');
    expect(ids('2.2')).not.toContain('4.1.1');
  });

  it('defaults legacy configs to 2.1 AA', () => {
    expect(resolveTarget({ wcagVersion: '2.2' })).toEqual({ version: '2.2', level: 'AA' });
    expect(resolveTarget(undefined)).toEqual({ version: '2.1', level: 'AA' });
    expect(resolveTarget({ wcagVersion: 'x', wcagLevel: 'AAA' })).toEqual({ version: '2.1', level: 'AAA' });
  });

  it('parses two-digit criterion tags', () => {
    expect(criterionFromTag('wcag143')).toBe('1.4.3');
    expect(criterionFromTag('wcag1410')).toBe('1.4.10');
    expect(criterionFromTag('wcag2411')).toBe('2.4.11');
    expect(criterionFromTag('wcag21aa')).toBeNull();
    expect(criterionFromTag('best-practice')).toBeNull();
    expect(tagFromCriterion('2.5.8')).toBe('wcag258');
  });

  it('has unique ids and a manual recipe for every criterion', () => {
    const ids = WCAG_CRITERIA.map(c => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(WCAG_CRITERIA.every(c => c.howToTest.length > 20)).toBe(true);
  });
});

describe('numbers quoted on the landing page', () => {
  it('splits the 86 WCAG 2.2 criteria into 38 the scan checks and 48 for a person', () => {
    const current = criteriaInScope({ version: '2.2', level: 'AAA' });
    expect(current).toHaveLength(86);
    expect(current.filter(criterion => criterion.automation === 'manual')).toHaveLength(48);
  });
});
