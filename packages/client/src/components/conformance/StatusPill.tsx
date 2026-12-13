import { STATUS_META } from '../../lib/constants';
import type { CriterionStatus } from '../../types';

export function StatusPill({ status, long = false }: { status: CriterionStatus; long?: boolean }) {
  const meta = STATUS_META[status];
  return <span className={`tag ${meta.tone}`}>{long ? meta.long : meta.label}</span>;
}
