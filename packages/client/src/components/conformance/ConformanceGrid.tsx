import { STATUS_META } from '../../lib/constants';
import type { CriterionResult } from '../../types';

const PRINCIPLES: CriterionResult['principle'][] = ['Perceivable', 'Operable', 'Understandable', 'Robust'];

interface Props {
  criteria: CriterionResult[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

/** Every in-scope criterion as a flat square, grouped by WCAG principle. Each square opens its detail row. */
export function ConformanceGrid({ criteria, selectedId, onSelect }: Props) {
  return (
    <div className="tiles">
      {PRINCIPLES.map(principle => {
        const items = criteria.filter(c => c.principle === principle);
        if (items.length === 0) return null;
        const fails = items.filter(c => c.status === 'fail').length;
        return (
          <section key={principle} aria-labelledby={`grid-${principle}`} className="inset flex-[1_1_260px]">
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h3 id={`grid-${principle}`} className="text-display-label">{principle}</h3>
              <span className="text-meta text-foreground-muted">{items.length} criteria{fails ? ` · ${fails} failing` : ''}</span>
            </div>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(52px,1fr))] gap-1.5">
              {items.map(c => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(c.id)}
                    aria-label={`${c.id} ${c.name}, Level ${c.level}: ${STATUS_META[c.status].label}`}
                    aria-current={selectedId === c.id ? 'true' : undefined}
                    title={`${c.id} ${c.name}`}
                    className={`flex h-12 w-full flex-col items-center justify-center gap-0.5 rounded-[12px] text-[11px] font-semibold leading-none hover:brightness-[0.93] ${STATUS_META[c.status].tone} ${
                      selectedId === c.id ? 'outline outline-2 outline-offset-2 outline-ink' : ''
                    }`}
                  >
                    <span>{c.id}</span>
                    <span aria-hidden="true">{STATUS_META[c.status].symbol}</span>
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
