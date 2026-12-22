import { describe, expect, it } from 'vitest';
import { calculateScore } from '../src/services/score.js';

const counts = (over = {}) => ({ critical: 0, serious: 0, moderate: 0, minor: 0, ...over });

describe('calculateScore', () => {
  it('gives 100 only when nothing was found', () => {
    expect(calculateScore(counts(), 3)).toBe(100);
    expect(calculateScore(counts({ minor: 1 }), 500)).toBe(99);
  });

  it('matches the examples in its description', () => {
    expect(calculateScore(counts({ serious: 1 }), 1)).toBe(90);
    expect(calculateScore(counts({ critical: 1 }), 1)).toBe(78);
    expect(calculateScore(counts({ serious: 10 }), 1)).toBe(37);
  });

  it('rises when a problem is fixed, also on a page with many', () => {
    expect(calculateScore(counts({ serious: 15 }), 1)).toBeGreaterThan(calculateScore(counts({ serious: 20 }), 1));
    expect(calculateScore(counts({ serious: 20 }), 1)).toBeGreaterThan(0);
  });

  it('is an average per page', () => {
    expect(calculateScore(counts({ serious: 6 }), 3)).toBe(calculateScore(counts({ serious: 2 }), 1));
  });
});
