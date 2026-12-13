interface LogoProps {
  className?: string;
}

/** AccessPulse mark: a pulse line crossing a rounded square. Decorative; the wordmark carries the name. */
export function LogoMark({ className = 'w-8 h-8' }: LogoProps) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="ap-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8f7cff" />
          <stop offset="0.55" stopColor="#3ee0f5" />
          <stop offset="1" stopColor="#c6f432" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="9" fill="#0e121b" stroke="url(#ap-mark)" strokeWidth="2" />
      <path d="M5 17h5l2.5-6 4 11 3-8 1.8 3H27" fill="none" stroke="url(#ap-mark)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
