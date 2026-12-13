import type { CSSProperties } from 'react';

/**
 * Decorative hero visual: the 55 WCAG 2.2 AA success criteria as tiles that
 * light up as a scan beam sweeps across. Purely illustrative (aria-hidden);
 * the statuses are a fixed demo, not a real result.
 */
const CRITERIA = [
  '1.1.1', '1.2.1', '1.2.2', '1.2.3', '1.2.4', '1.2.5', '1.3.1', '1.3.2', '1.3.3', '1.3.4', '1.3.5',
  '1.4.1', '1.4.2', '1.4.3', '1.4.4', '1.4.5', '1.4.10', '1.4.11', '1.4.12', '1.4.13', '2.1.1', '2.1.2',
  '2.1.4', '2.2.1', '2.2.2', '2.3.1', '2.4.1', '2.4.2', '2.4.3', '2.4.4', '2.4.5', '2.4.6', '2.4.7',
  '2.4.11', '2.5.1', '2.5.2', '2.5.3', '2.5.4', '2.5.7', '2.5.8', '3.1.1', '3.1.2', '3.2.1', '3.2.2',
  '3.2.3', '3.2.4', '3.2.6', '3.3.1', '3.3.2', '3.3.3', '3.3.4', '3.3.7', '3.3.8', '4.1.2', '4.1.3',
];

const DEMO: Record<string, 'fail' | 'review' | 'pass' | 'na'> = {
  '1.1.1': 'fail', '1.3.5': 'fail', '1.4.3': 'fail', '1.4.10': 'fail', '1.4.11': 'fail', '2.4.7': 'fail', '2.4.11': 'fail', '2.1.1': 'fail',
  '1.2.2': 'na', '1.2.1': 'na', '1.2.3': 'na', '1.2.4': 'na', '1.2.5': 'na',
  '2.4.2': 'review', '3.2.3': 'review', '2.4.5': 'review', '3.2.6': 'review', '1.4.12': 'review',
  '3.1.1': 'pass', '4.1.2': 'pass', '1.3.1': 'pass', '2.4.4': 'pass', '2.5.3': 'pass', '2.1.2': 'pass', '2.5.8': 'pass', '2.4.1': 'pass', '3.1.2': 'pass', '2.4.6': 'pass', '1.4.4': 'pass',
};

const COLOR: Record<string, string> = {
  fail: '#ff6b6b',
  review: '#f5c84b',
  pass: '#3ddc97',
  na: '#8792a6',
  manual: '#8f9dff',
};

export function HeroPulse() {
  return (
    <div className="relative" aria-hidden="true">
      <div className="absolute -inset-2 sm:-inset-8 rounded-[40px] bg-gradient-to-br from-accent/20 via-cyan/10 to-lime/10 blur-2xl" />
      <div className="glass relative overflow-hidden rounded-[32px] p-5 shadow-float sm:p-6">
        <div className="mb-4 flex items-center justify-between text-xs text-foreground-muted">
          <span className="flex items-center gap-2 font-code">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-lime" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-lime" />
            </span>
            scanning acme-bar.org · WCAG 2.2 AA
          </span>
          <span className="font-code">55 criteria</span>
        </div>
        <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-11">
          {CRITERIA.map((id, i) => {
            const status = DEMO[id] ?? 'manual';
            const style = {
              '--tile': COLOR[status],
              animationDelay: `${(i % 11) * 0.12 + Math.floor(i / 11) * 0.05}s`,
            } as CSSProperties;
            return (
              <div key={id} className="hero-tile" style={style}>
                <span>{id}</span>
              </div>
            );
          })}
        </div>
        <div className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-beam bg-gradient-to-r from-transparent via-white/10 to-transparent" />
        <div className="mt-5 grid grid-cols-4 gap-2 text-center text-[11px] sm:text-xs">
          {[
            ['8', 'fail', 'Fails'],
            ['5', 'review', 'Review'],
            ['11', 'pass', 'Auto-pass'],
            ['31', 'manual', 'Manual'],
          ].map(([n, s, label]) => (
            <div key={s} className="rounded-xl border border-white/10 bg-background/50 px-2 py-2">
              <div className="font-heading text-lg font-bold" style={{ color: COLOR[s] }}>{n}</div>
              <div className="text-foreground-muted">{label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
