import { useEffect, useMemo, useRef } from 'react';
import { ExternalLink, ClipboardList, FlaskConical, Info, Plus, Minus } from 'lucide-react';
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
  /** The free version of a report, where most findings have no details. */
  locked?: boolean;
}

export function CriteriaList({ criteria, filters, onToggleFilter, selectedId, counts, locked = false }: Props) {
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
              className="filter-pill"
            >
              <span className={`dot ${STATUS_META[status].dot}`} aria-hidden="true" />
              {STATUS_META[status].label}
              <span className="text-[11.5px] font-bold opacity-80">{counts[status]}</span>
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <p className="p-5 text-foreground-muted">
          No criteria match these filters.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {visible.map(c => (
            <li key={c.id}>
              <details
                id={criterionAnchor(c.id)}
                ref={el => { refs.current[c.id] = el; }}
                className="group rounded-row bg-soft"
              >
                <summary className="flex cursor-pointer list-none items-start gap-3 rounded-row py-2.5 pl-2 pr-3.5 [&::-webkit-details-marker]:hidden">
                  <span className="icon-disc font-semibold text-[11px] text-ink">{c.id}</span>
                  <span className="min-w-0 flex-1 pt-1">
                    <span className="row-title block wrap-anywhere">{c.name}</span>
                    <span className="block text-secondary text-foreground-muted">Level {c.level}{c.since !== '2.0' ? ` · new in ${c.since}` : ''}</span>
                  </span>
                  {c.failures.length > 0 && (
                    <span className="hidden pt-1.5 text-meta text-foreground-muted sm:inline">
                      {(() => { const n = c.failures.reduce((sum, f) => sum + f.instances, 0); return `${n} instance${n === 1 ? '' : 's'}`; })()}
                    </span>
                  )}
                  <span className="pt-1"><StatusPill status={c.status} /></span>
                  <Plus className="mt-1.5 h-4 w-4 flex-shrink-0 text-foreground-muted group-open:hidden" strokeWidth={1.8} aria-hidden="true" />
                  <Minus className="mt-1.5 hidden h-4 w-4 flex-shrink-0 text-foreground-muted group-open:block" strokeWidth={1.8} aria-hidden="true" />
                </summary>
                <div className="flex flex-col gap-4 px-3.5 pb-4 pt-1 sm:pl-[50px]">
                  {c.note && (
                    <p className="flex gap-2 text-secondary text-foreground-muted">
                      <Info className="mt-0.5 h-4 w-4 flex-shrink-0" strokeWidth={1.8} aria-hidden="true" />
                      {c.note}
                    </p>
                  )}

                  {c.failures.length > 0 && (
                    <div>
                      <h4 className="caps mb-2">Failures</h4>
                      <ul className="flex flex-col gap-1.5">
                        {c.failures.map(f => (
                          <li key={f.ruleId} className="row-compact flex-wrap items-start bg-tile">
                            <span className="dot mt-1.5 bg-dot-error" aria-hidden="true" />
                            <span className="min-w-0 flex-[1_1_220px]">
                              <span className="block text-[13.5px] font-semibold">{f.help}</span>
                              <span className="block font-code text-meta text-foreground-muted wrap-anywhere">{f.ruleId}</span>
                            </span>
                            <span className="flex items-center gap-3 pl-[18px] text-meta text-foreground-muted sm:pl-0">
                              {f.instances} on {f.pages} page{f.pages === 1 ? '' : 's'}
                              {f.helpUrl && (
                                <a href={f.helpUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-link hover:text-ink">
                                  Guide<ExternalLink className="h-3 w-3" strokeWidth={1.8} aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span>
                                </a>
                              )}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-2 hint">{locked ? 'The full report lists' : 'See the Issues tab for'} every element, its HTML and a suggested fix.</p>
                    </div>
                  )}

                  {c.reviews.length > 0 && (
                    <div>
                      <h4 className="caps mb-2">Flagged for review</h4>
                      <ul className="flex flex-col gap-1.5">
                        {c.reviews.map(r => (
                          <li key={r.ruleId} className="rounded-compact bg-tile px-3 py-2.5">
                            <p className="flex gap-2.5 text-[13.5px] font-semibold"><span className="dot mt-1.5 bg-dot-warn" aria-hidden="true" /><span className="min-w-0 wrap-anywhere">{r.message}</span></p>
                            <p className="mt-1 pl-[18px] text-meta text-foreground-muted">
                              {r.source === 'axe' ? 'axe-core' : r.source === 'site' ? 'Cross-page check' : 'AccessPulse check'} · {r.instances} item{r.instances === 1 ? '' : 's'}
                              {r.pages.length > 0 && ` · ${r.pages.length} page${r.pages.length === 1 ? '' : 's'}`}
                            </p>
                            {r.samples.length > 0 && (
                              <ul className="mt-1.5 flex flex-col gap-0.5 pl-[18px]">
                                {r.samples.slice(0, 3).map(s => (
                                  <li key={s.selector} className="truncate font-code text-meta text-foreground-muted">{s.selector}{s.label ? ` — ${s.label}` : ''}</li>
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
                      <h4 className="caps mb-2 flex items-center gap-2">
                        <FlaskConical className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />Automated evidence
                      </h4>
                      <ul className="flex flex-col gap-1 text-secondary text-foreground-muted">
                        {c.evidence.map(e => <li key={e} className="flex items-center gap-2"><span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-dot-off" aria-hidden="true" />{e}</li>)}
                      </ul>
                    </div>
                  )}

                  <div className="rounded-inset bg-tile px-4 py-3.5">
                    <h4 className="caps mb-1 flex items-center gap-2">
                      <ClipboardList className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />How to test by hand
                    </h4>
                    <p className="text-[13.5px]">{c.howToTest}</p>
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
