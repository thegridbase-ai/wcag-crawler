type Impact = 'critical' | 'serious' | 'moderate' | 'minor';
export type SeverityCounts = Record<Impact, number>;

const WEIGHTS: SeverityCounts = { critical: 25, serious: 10, moderate: 3, minor: 1 };

/**
 * 0 to 100. Every problem lowers it, serious ones more, but it falls ever more
 * slowly, so fixing something shows even on a page with many problems. One
 * serious problem per page gives 90, one critical 78, ten serious 37.
 */
export function calculateScore(counts: SeverityCounts, pages: number): number {
  const weighted = (Object.keys(WEIGHTS) as Impact[]).reduce((sum, impact) => sum + counts[impact] * WEIGHTS[impact], 0);
  if (weighted === 0) return 100;
  return Math.min(99, Math.round(100 * Math.exp(-weighted / Math.max(1, pages) / 100)));
}
