import { STATUS_META } from '../../lib/constants';
import type { CriterionStatus } from '../../types';

export function StatusPill({ status, long = false }: { status: CriterionStatus; long?: boolean }) {
  const meta = STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${meta.soft} ${meta.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.bg}`} aria-hidden="true" />
      {long ? meta.long : meta.label}
    </span>
  );
}
