interface LogoProps {
  className?: string;
}

/** AccessPulse mark: a pulse line on an ink disc. Decorative; the wordmark carries the name. */
export function LogoMark({ className = 'w-8 h-8' }: LogoProps) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <circle cx="16" cy="16" r="16" fill="#121212" />
      <path d="M6 17h4.5l2.5-6 4 11 3-8 1.6 3H26" fill="none" stroke="#C6F35E" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
