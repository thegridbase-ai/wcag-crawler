import { useState } from 'react';
import { Keyboard, Ear, MoveHorizontal, AlertTriangle } from 'lucide-react';
import type { PageInsight } from '../../types';

function pathOf(url: string): string {
  try {
    const u = new URL(url);
    return `${u.pathname}${u.search}` || '/';
  } catch {
    return url;
  }
}

export function PageInsights({ insights }: { insights: PageInsight[] }) {
  const [selected, setSelected] = useState(0);
  if (insights.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-border p-8 text-center text-foreground-muted">
        This scan ran without keyboard and reading-order checks. Turn on “Keyboard, reflow &amp; focus tests” and rescan.
      </p>
    );
  }
  const page = insights[Math.min(selected, insights.length - 1)];
  const kb = page.keyboard;

  return (
    <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
      <nav aria-label="Pages" className="rounded-3xl border border-border bg-surface/60 p-2 lg:max-h-[640px] lg:overflow-auto">
        <ul className="space-y-1">
          {insights.map((p, i) => (
            <li key={p.url}>
              <button
                type="button"
                onClick={() => setSelected(i)}
                aria-current={i === selected ? 'page' : undefined}
                className={`w-full rounded-2xl px-3 py-2.5 text-left text-sm transition-colors ${
                  i === selected ? 'bg-muted text-foreground' : 'text-foreground-muted hover:bg-muted/60 hover:text-foreground'
                }`}
              >
                <span className="block truncate font-medium">{p.title || pathOf(p.url)}</span>
                <span className="block truncate font-code text-xs text-foreground-muted">{pathOf(p.url)}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-border bg-surface/60 p-4">
            <p className="flex items-center gap-2 text-xs text-foreground-muted"><Keyboard className="h-4 w-4" aria-hidden="true" />Tab stops</p>
            <p className="mt-1 font-heading text-2xl font-bold">{kb ? kb.stops : '—'}</p>
            <p className="text-xs text-foreground-muted">{kb ? (kb.trap ? 'Keyboard trap found' : kb.completed ? 'Full cycle completed' : 'Walk stopped early') : 'Not run'}</p>
          </div>
          <div className="rounded-2xl border border-border bg-surface/60 p-4">
            <p className="text-xs text-foreground-muted">Skip link</p>
            <p className={`mt-1 font-heading text-2xl font-bold ${kb?.skipLink === 'ok' ? 'text-status-pass' : kb?.skipLink === 'hidden' ? 'text-status-fail' : 'text-status-review'}`}>
              {kb ? { ok: 'First stop', hidden: 'Stays hidden', missing: 'Not found' }[kb.skipLink] : '—'}
            </p>
            <p className="text-xs text-foreground-muted">First Tab stop on the page</p>
          </div>
          <div className="rounded-2xl border border-border bg-surface/60 p-4">
            <p className="flex items-center gap-2 text-xs text-foreground-muted"><MoveHorizontal className="h-4 w-4" aria-hidden="true" />Width at 320 px</p>
            <p className={`mt-1 font-heading text-2xl font-bold ${page.reflow?.overflow ? 'text-status-fail' : 'text-status-pass'}`}>
              {page.reflow ? `${page.reflow.scrollWidth}px` : '—'}
            </p>
            <p className="text-xs text-foreground-muted">{page.reflow ? (page.reflow.overflow ? 'Scrolls sideways' : 'Reflows cleanly') : 'Not run'}</p>
          </div>
        </div>

        {kb && kb.order.length > 0 && (
          <section aria-labelledby="tab-order-heading" className="rounded-3xl border border-border bg-surface/60 p-5">
            <h3 id="tab-order-heading" className="mb-1 text-base font-bold">Tab order</h3>
            <p className="mb-4 text-xs text-foreground-muted">Recorded with real Tab presses. Red stops showed no visible focus indicator.</p>
            <ol className="flex flex-wrap gap-1.5">
              {kb.order.map((stop, i) => (
                <li
                  key={`${stop.selector}-${i}`}
                  className={`max-w-[16rem] truncate rounded-lg border px-2.5 py-1 text-xs ${
                    stop.indicator ? 'border-white/10 bg-white/5 text-foreground' : 'border-status-fail/60 bg-status-fail/10 text-foreground'
                  }`}
                  title={stop.selector}
                >
                  <span className="mr-1 font-code text-foreground-muted">{i + 1}</span>
                  {stop.label || stop.selector}
                  {!stop.indicator && <span className="sr-only"> (no visible focus)</span>}
                </li>
              ))}
            </ol>
          </section>
        )}

        <section aria-labelledby="reading-heading" className="rounded-3xl border border-border bg-surface/60 p-5">
          <h3 id="reading-heading" className="mb-1 flex items-center gap-2 text-base font-bold"><Ear className="h-4 w-4" aria-hidden="true" />Reading order preview</h3>
          <p className="mb-4 flex items-start gap-2 text-xs text-status-review">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
            Simulated with Guidepup Virtual Screen Reader. Use it to plan a manual test; it is not evidence that VoiceOver, NVDA or JAWS work.
          </p>
          {page.readingOrder && page.readingOrder.length > 0 ? (
            <ol className="max-h-80 space-y-1 overflow-auto rounded-2xl bg-background/60 p-3 font-code text-xs">
              {page.readingOrder.map((phrase, i) => (
                <li key={i} className="flex gap-3">
                  <span className="w-6 flex-shrink-0 text-right text-foreground-muted">{i + 1}</span>
                  <span className={/^(end of|document$)/.test(phrase) ? 'text-foreground-muted' : 'text-foreground'}>{phrase}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-foreground-muted">The preview runs on the first 10 pages of a scan; none was recorded for this page.</p>
          )}
        </section>
      </div>
    </div>
  );
}
