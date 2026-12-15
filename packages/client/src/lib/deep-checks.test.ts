import { describe, expect, it } from 'vitest';
import { pagesMissingDeepChecks } from './deep-checks';

describe('pagesMissingDeepChecks', () => {
  it('is zero when every deep check ran on every page', () => {
    expect(pagesMissingDeepChecks(9, { axe: 9, inventory: 9, keyboard: 9, 'text-spacing': 9, reflow: 9 })).toBe(0);
  });

  it('counts a page that was closed after the first checks', () => {
    expect(pagesMissingDeepChecks(9, { axe: 9, inventory: 9, keyboard: 8, 'text-spacing': 8, reflow: 8 })).toBe(1);
  });

  it('counts a page whose keyboard walk alone timed out', () => {
    expect(pagesMissingDeepChecks(3, { axe: 3, inventory: 3, keyboard: 2, 'text-spacing': 3, reflow: 3 })).toBe(1);
  });

  it('counts every page when no deep check ran', () => {
    expect(pagesMissingDeepChecks(4, { axe: 4 })).toBe(4);
  });
});
