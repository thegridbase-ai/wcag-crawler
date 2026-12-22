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

const POPUP_RESULT = {
  escape: 'closes with Escape',
  button: 'closes with its close button',
  forced: 'could not be closed with the keyboard, so the scan hid it',
  open: 'stayed open, so the page behind it was not tested',
};

export function PageInsights({ insights }: { insights: PageInsight[] }) {
  const [selected, setSelected] = useState(0);
  if (insights.length === 0) {
    return (
      <div className="tile">
        <p className="p-5 text-foreground-muted">
          This scan ran without the keyboard and zoom tests. Turn them on under Options and scan again.
        </p>
      </div>
    );
  }
  const page = insights[Math.min(selected, insights.length - 1)];
  const kb = page.keyboard;
  const skip = kb ? { ok: ['First stop', 'bg-dot-ok'], hidden: ['Stays hidden', 'bg-dot-error'], missing: ['Not found', 'bg-dot-warn'] }[kb.skipLink] : null;

  return (
    <div className="tiles">
      <nav aria-label="Pages" className="tile flex-[1_1_260px] self-start lg:max-h-[720px] lg:overflow-auto">
        <p className="caps mb-3">Pages</p>
        <ul className="flex flex-col gap-1.5">
          {insights.map((p, i) => (
            <li key={p.url}>
              <button
                type="button"
                onClick={() => setSelected(i)}
                aria-current={i === selected ? 'page' : undefined}
                className={`w-full rounded-compact px-3 py-2 text-left transition-colors ${
                  i === selected ? 'bg-ink text-tile' : 'bg-soft hover:bg-hover'
                }`}
              >
                <span className="block truncate text-[13.5px] font-semibold">{p.title || pathOf(p.url)}</span>
                <span className={`block truncate text-meta ${i === selected ? 'opacity-80' : 'text-foreground-muted'}`}>{pathOf(p.url)}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex min-w-0 flex-[3_1_520px] flex-col gap-4">
        <div className="tile">
          <div className="flex flex-wrap gap-x-10 gap-y-4">
            <div className="min-w-[140px] border-t border-hairline pt-3">
              <p className="stat-num">{kb ? kb.stops : '—'}</p>
              <p className="flex items-center gap-1.5 text-meta font-semibold"><Keyboard className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />Stops with the Tab key</p>
              <p className="text-meta text-foreground-muted">{kb ? (kb.trap ? 'Keyboard trap found' : kb.completed ? 'Whole page walked' : 'Stopped early') : 'Not run'}</p>
            </div>
            <div className="min-w-[140px] border-t border-hairline pt-3">
              <p className="font-heading text-display-label">{skip ? skip[0] : '—'}</p>
              <p className="text-meta font-semibold">Skip link</p>
              {skip && <p className="status"><span className={`dot ${skip[1]}`} aria-hidden="true" />First Tab stop on the page</p>}
            </div>
            <div className="min-w-[140px] border-t border-hairline pt-3">
              <p className="stat-num">{page.reflow ? `${page.reflow.scrollWidth}px` : '—'}</p>
              <p className="flex items-center gap-1.5 text-meta font-semibold"><MoveHorizontal className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />Width on a 320 px screen</p>
              {page.reflow && (
                <p className="status"><span className={`dot ${page.reflow.overflow ? 'bg-dot-error' : 'bg-dot-ok'}`} aria-hidden="true" />{page.reflow.overflow ? 'Scrolls sideways' : 'Fits the screen'}</p>
              )}
            </div>
          </div>
          {kb?.popups && kb.popups.length > 0 && (
            <ul className="mt-5 flex flex-col gap-1.5">
              {kb.popups.map((popup, i) => (
                <li key={`${popup.label}-${i}`} className="row-compact">
                  <span className={`dot ${popup.closedWith === 'escape' || popup.closedWith === 'button' ? 'bg-dot-ok' : 'bg-dot-error'}`} aria-hidden="true" />
                  <span className="min-w-0 wrap-anywhere">Popup “{popup.label}”: {POPUP_RESULT[popup.closedWith ?? 'open']}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {kb && kb.order.length > 0 && (
          <section aria-labelledby="tab-order-heading" className="tile">
            <h3 id="tab-order-heading" className="text-section-heading">Order of the Tab key</h3>
            <p className="mb-4 text-secondary text-foreground-muted">The order in which people reach each element. Nothing on screen showed the focus at the orange ones.</p>
            <ol className="flex flex-wrap gap-1.5">
              {kb.order.map((stop, i) => (
                <li
                  key={`${stop.selector}-${i}`}
                  className={`tag max-w-[16rem] overflow-hidden ${stop.indicator ? 'tone-neutral' : 'tone-urgent'}`}
                  title={stop.selector}
                >
                  <span className="font-normal">{i + 1}</span>
                  <span className="truncate">{stop.label || stop.selector}</span>
                  {!stop.indicator && <span className="sr-only"> (no visible focus)</span>}
                </li>
              ))}
            </ol>
          </section>
        )}

        <section aria-labelledby="reading-heading" className="tile">
          <h3 id="reading-heading" className="flex items-center gap-2 text-section-heading"><Ear className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />What a screen reader would read</h3>
          <p className="mb-4 mt-1 flex items-start gap-2 text-secondary font-semibold text-urgent">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" strokeWidth={1.8} aria-hidden="true" />
            This is a simulation. Test with a real screen reader, such as VoiceOver or NVDA, before you rely on it.
          </p>
          {page.readingOrder && page.readingOrder.length > 0 ? (
            <ol className="inset divided flex max-h-80 flex-col overflow-auto" tabIndex={0} aria-labelledby="reading-heading">
              {page.readingOrder.map((phrase, i) => (
                <li key={i} className="flex gap-3 py-1.5 text-[13px]">
                  <span className="w-6 flex-shrink-0 text-right text-meta text-foreground-muted">{i + 1}</span>
                  <span className={`min-w-0 wrap-anywhere ${/^(end of|document$)/.test(phrase) ? 'text-foreground-muted' : ''}`}>{phrase}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="p-5 text-foreground-muted">The preview runs on the first 10 pages of a scan; none was recorded for this page.</p>
          )}
        </section>
      </div>
    </div>
  );
}
