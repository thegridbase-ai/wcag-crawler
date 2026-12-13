import { STATUS_META } from '../../lib/constants';

/**
 * Example criteria board for the landing page: the 55 WCAG 2.2 AA success
 * criteria as small flat squares coloured by status. Illustrative only.
 */
const CRITERIA = [
  '1.1.1', '1.2.1', '1.2.2', '1.2.3', '1.2.4', '1.2.5', '1.3.1', '1.3.2', '1.3.3', '1.3.4', '1.3.5',
  '1.4.1', '1.4.2', '1.4.3', '1.4.4', '1.4.5', '1.4.10', '1.4.11', '1.4.12', '1.4.13', '2.1.1', '2.1.2',
  '2.1.4', '2.2.1', '2.2.2', '2.3.1', '2.4.1', '2.4.2', '2.4.3', '2.4.4', '2.4.5', '2.4.6', '2.4.7',
  '2.4.11', '2.5.1', '2.5.2', '2.5.3', '2.5.4', '2.5.7', '2.5.8', '3.1.1', '3.1.2', '3.2.1', '3.2.2',
  '3.2.3', '3.2.4', '3.2.6', '3.3.1', '3.3.2', '3.3.3', '3.3.4', '3.3.7', '3.3.8', '4.1.2', '4.1.3',
];

type Demo = 'fail' | 'review' | 'pass' | 'na' | 'manual';
const DEMO: Record<string, Demo> = {
  '1.1.1': 'fail', '1.3.5': 'fail', '1.4.3': 'fail', '1.4.10': 'fail', '1.4.11': 'fail', '2.4.7': 'fail', '2.4.11': 'fail', '2.1.1': 'fail',
  '1.2.2': 'na', '1.2.1': 'na', '1.2.3': 'na', '1.2.4': 'na', '1.2.5': 'na',
  '2.4.2': 'review', '3.2.3': 'review', '2.4.5': 'review', '3.2.6': 'review', '1.4.12': 'review',
  '3.1.1': 'pass', '4.1.2': 'pass', '1.3.1': 'pass', '2.4.4': 'pass', '2.5.3': 'pass', '2.1.2': 'pass', '2.5.8': 'pass', '2.4.1': 'pass', '3.1.2': 'pass', '2.4.6': 'pass', '1.4.4': 'pass',
};

const COUNTS = CRITERIA.reduce<Record<Demo, number>>((acc, id) => {
  acc[DEMO[id] ?? 'manual']++;
  return acc;
}, { fail: 0, review: 0, pass: 0, manual: 0, na: 0 });

export function HeroPulse() {
  return (
    <figure className="m-0">
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(52px,1fr))] gap-1.5" aria-hidden="true">
        {CRITERIA.map(id => {
          const status = DEMO[id] ?? 'manual';
          return (
            <li key={id} className={`flex h-11 items-center justify-center rounded-[12px] text-[11px] font-semibold ${STATUS_META[status].tone}`}>
              {id}
            </li>
          );
        })}
      </ul>
      <figcaption className="mt-4 flex flex-wrap gap-2">
        {(['fail', 'review', 'pass', 'manual', 'na'] as const).map(status => (
          <span key={status} className={`chip ${STATUS_META[status].tone}`}>
            {COUNTS[status]} {STATUS_META[status].label.toLowerCase()}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
