/** Deep checks that run on every page, in order. A page closed partway keeps the early ones only. */
const DEEP_CHECKS = ['inventory', 'keyboard', 'text-spacing', 'reflow'];

/** Pages on which at least one deep check did not finish, judged by the check that ran least. */
export function pagesMissingDeepChecks(pagesTested: number, checksRun: Record<string, number>): number {
  const fewest = Math.min(...DEEP_CHECKS.map(id => checksRun[id] ?? 0));
  return Math.max(0, pagesTested - fewest);
}
