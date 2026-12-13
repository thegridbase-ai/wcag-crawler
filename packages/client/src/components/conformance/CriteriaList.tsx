import { useEffect, useMemo, useRef } from 'react';
import { ExternalLink, ClipboardList, FlaskConical, Info } from 'lucide-react';
import { STATUS_META } from '../../lib/constants';
import type { CriterionResult, CriterionStatus } from '../../types';
import { StatusPill } from './StatusPill';

const ORDER: CriterionStatus[] = ['fail', 'review', 'pass', 'manual', 'na'];

export function criterionAnchor(id: string): string {
  return `criterion-${id.replace(/\./g, '-')}`;
}

interface Props {
  criteria: CriterionResult[];
  filters: Set<CriterionStatus>;
  onToggleFilter: (status: CriterionStatus) => void;
  selectedId: string | null;
  counts: Record<CriterionStatus, number>;
}

export function CriteriaList({ criteria, filters, onToggleFilter, selectedId, counts }: Props) {
  const refs = useRef<Record<string, HTMLDetailsElement | null>>({});
  const visible = useMemo(() => criteria.filter(c => filters.has(c.status) || c.id === selectedId), [criteria, filters, selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    const el = refs.current[selectedId];
    if (el) {
      el.open = true;
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      el.querySelector('summary')?.focus({ preventScroll: true });
    }
  }, [selectedId]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Show criteria by status">
        {ORDER.map(status => {
          const active = filters.has(status);
          return (
            <button
              key={status}
              type="button"
              aria-pressed={active}
              onClick={() => onToggleFilter(status)}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors ${
                active ? `border-transparent ${STATUS_META[status].soft} ${STATUS_META[status].text}` : 'border-border text-foreground-muted hover:text-foreground'
              }`}
            >
              <span aria-hidden="true">{STATUS_META[status].symbol}</span>
              {STATUS_META[status].label}
              <span className="rounded-full bg-background/50 px-1.5 text-xs">{counts[status]}</span>
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-8 text-center text-foreground-muted">
          No criteria match these filters.
        </p>
      ) : (
        <ul className="space-y-2">
          {visible.map(c => (
            <li key={c.id}>
              <details
                id={criterionAnchor(c.id)}
                ref={el => { refs.current[c.id] = el; }}
                className="group rounded-2xl border border-border bg-surface/60 open:border-foreground-muted/40 open:bg-surface"
              >
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl px-4 py-3.5">
                  <span className="w-14 font-code text-sm font-semibold">{c.id}</span>
                  <span className="min-w-0 flex-1 font-medium">
                    {c.name}
                    <span className="ml-2 text-xs font-normal text-foreground-muted">Level {c.level}{c.since !== '2.0' ? ` · new in ${c.since}` : ''}</span>
                  </span>
                  {c.failures.length > 0 && (
                    <span className="text-xs text-foreground-muted">
                      {(() => { const n = c.failures.reduce((sum, f) => sum + f.instances, 0); return `${n} instance${n === 1 ? '' : 's'}`; })()}
                    </span>
                  )}
                  <StatusPill status={c.status} />
                  <span className="text-lg text-foreground-muted transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <div className="space-y-5 border-t border-border px-4 pb-5 pt-4 text-sm">
                  {c.note && (
                    <p className="flex gap-2 text-foreground-muted">
                      <Info className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
                      {c.note}
                    </p>
                  )}

                  {c.failures.length > 0 && (
                    <div>
                      <h4 className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-status-fail">Failures</h4>
                      <ul className="space-y-2">
                        {c.failures.map(f => (
                          <li key={f.ruleId} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-status-fail/30 bg-status-fail/5 px-3 py-2.5">
                            <span>
                              <span className="font-medium">{f.help}</span>
                              <span className="ml-2 font-code text-xs text-foreground-muted">{f.ruleId}</span>
                            </span>
                            <span className="flex items-center gap-3 text-xs text-foreground-muted">
                              {f.instances} on {f.pages} page{f.pages === 1 ? '' : 's'}
                              {f.helpUrl && (
                                <a href={f.helpUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-cyan hover:underline">
                                  Guide<ExternalLink className="h-3 w-3" aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span>
                                </a>
                              )}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-2 text-xs text-foreground-muted">See the Issues tab for every element, its HTML and a suggested fix.</p>
                    </div>
                  )}

                  {c.reviews.length > 0 && (
                    <div>
                      <h4 className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-status-review">Flagged for review</h4>
                      <ul className="space-y-2">
                        {c.reviews.map(r => (
                          <li key={r.ruleId} className="rounded-xl border border-status-review/30 bg-status-review/5 px-3 py-2.5">
                            <p>{r.message}</p>
                            <p className="mt-1 text-xs text-foreground-muted">
                              {r.source === 'axe' ? 'axe-core' : r.source === 'site' ? 'Cross-page check' : 'AccessPulse check'} · {r.instances} item{r.instances === 1 ? '' : 's'}
                              {r.pages.length > 0 && ` · ${r.pages.length} page${r.pages.length === 1 ? '' : 's'}`}
                            </p>
                            {r.samples.length > 0 && (
                              <ul className="mt-2 space-y-1">
                                {r.samples.slice(0, 3).map(s => (
                                  <li key={s.selector} className="truncate font-code text-xs text-foreground-muted">{s.selector}{s.label ? ` — ${s.label}` : ''}</li>
                                ))}
                              </ul>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {c.evidence.length > 0 && (
                    <div>
                      <h4 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-foreground-muted">
                        <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />Automated evidence
                      </h4>
                      <ul className="list-inside list-disc space-y-1 text-foreground-muted">
                        {c.evidence.map(e => <li key={e}>{e}</li>)}
                      </ul>
                    </div>
                  )}

                  <div className="rounded-xl border border-status-manual/30 bg-status-manual/5 px-3 py-3">
                    <h4 className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-status-manual">
                      <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />How to test by hand
                    </h4>
                    <p>{c.howToTest}</p>
                  </div>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
