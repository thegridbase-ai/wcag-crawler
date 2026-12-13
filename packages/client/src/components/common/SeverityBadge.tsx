import { SEVERITY_COLORS } from '../../lib/constants';

interface SeverityBadgeProps {
  severity: 'critical' | 'serious' | 'moderate' | 'minor';
  size?: 'sm' | 'md';
}

export function SeverityBadge({ severity }: SeverityBadgeProps) {
  const colors = SEVERITY_COLORS[severity];
  return (
    <span className={`tag ${colors.tone}`}>
      <span className={`dot ${colors.dot}`} aria-hidden="true" />
      {severity}
    </span>
  );
}
