/** WCAG 2.2 criteria by how they can be tested, from the server's criteria catalog. */
const CHECKED_BY_SCAN = 38;
const CHECKED_BY_HAND = 48;

export function CriteriaCount() {
  const total = CHECKED_BY_SCAN + CHECKED_BY_HAND;
  return (
    <div>
      <p className="caps">Every criterion accounted for</p>
      <div className="mt-5 flex items-end gap-4">
        <p className="hero-num" aria-hidden="true">{total}</p>
        <p className="min-w-0 pb-1 text-display-label font-heading">
          <span className="sr-only">{total} </span>WCAG 2.2 success criteria, each with a status
        </p>
      </div>
      <div className="mt-7 flex flex-wrap gap-2" aria-hidden="true">
        {Array.from({ length: total }, (_, index) => (
          <span
            key={index}
            className={`h-5 w-5 rounded-full border-2 border-ink ${index < CHECKED_BY_SCAN ? 'bg-ink' : ''}`}
          />
        ))}
      </div>
      <dl className="mt-7 grid grid-cols-2 gap-4">
        <div className="flex flex-col-reverse justify-end border-t-2 border-ink pt-3">
          <dt className="mt-1 text-secondary font-semibold">checked by the scan, fully or in part</dt>
          <dd className="stat-num">{CHECKED_BY_SCAN}</dd>
        </div>
        <div className="flex flex-col-reverse justify-end border-t-2 border-ink pt-3">
          <dt className="mt-1 text-secondary font-semibold">left for a person, with a test recipe for each</dt>
          <dd className="stat-num">{CHECKED_BY_HAND}</dd>
        </div>
      </dl>
    </div>
  );
}
