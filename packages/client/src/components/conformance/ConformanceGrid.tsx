import { STATUS_META } from '../../lib/constants';
import type { CriterionResult } from '../../types';

const PRINCIPLES: CriterionResult['principle'][] = ['Perceivable', 'Operable', 'Understandable', 'Robust'];

const TILE: Record<CriterionResult['status'], string> = {
  fail: 'border-status-fail/70 bg-status-fail/20 hover:bg-status-fail/30 shadow-[0_0_18px_rgba(255,107,107,0.25)]',
  review: 'border-status-review/70 bg-status-review/15 hover:bg-status-review/25',
  pass: 'border-status-pass/60 bg-status-pass/15 hover:bg-status-pass/25',
  manual: 'border-status-manual/40 bg-status-manual/10 hover:bg-status-manual/20',
  na: 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07]',
};

interface Props {
  criteria: CriterionResult[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

/** Every in-scope criterion as a tile, grouped by WCAG principle. Each tile jumps to its detail row. */
export function ConformanceGrid({ criteria, selectedId, onSelect }: Props) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {PRINCIPLES.map(principle => {
        const items = criteria.filter(c => c.principle === principle);
        if (items.length === 0) return null;
        const fails = items.filter(c => c.status === 'fail').length;
        return (
          <section key={principle} aria-labelledby={`grid-${principle}`} className="rounded-3xl border border-border bg-surface/60 p-4">
            <div className="mb-3 flex items-baseline justify-between">
              <h3 id={`grid-${principle}`} className="text-base font-bold">{principle}</h3>
              <span className="text-xs text-foreground-muted">{items.length} criteria{fails ? ` · ${fails} failing` : ''}</span>
            </div>
            <ul className="grid grid-cols-5 gap-1.5 sm:grid-cols-6 md:grid-cols-5">
              {items.map(c => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(c.id)}
                    aria-label={`${c.id} ${c.name}, Level ${c.level}: ${STATUS_META[c.status].label}`}
                    aria-current={selectedId === c.id ? 'true' : undefined}
                    title={`${c.id} ${c.name}`}
                    className={`flex aspect-square w-full flex-col items-center justify-center gap-0.5 rounded-lg border font-code text-[10px] font-medium leading-none text-foreground transition-all hover:-translate-y-0.5 ${TILE[c.status]} ${
                      selectedId === c.id ? 'ring-2 ring-foreground ring-offset-2 ring-offset-background' : ''
                    }`}
                  >
                    <span>{c.id}</span>
                    <span className={`text-[11px] ${STATUS_META[c.status].text}`} aria-hidden="true">{STATUS_META[c.status].symbol}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
