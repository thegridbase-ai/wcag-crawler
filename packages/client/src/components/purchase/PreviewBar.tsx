import { EyeOff } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { buyerPack, type ViewAs } from '../../lib/view-as';

export function PreviewBar() {
  const { viewAs, setViewAs } = useAuth();
  if (!viewAs) return null;

  const pack = buyerPack(viewAs);
  const options: Array<{ view: ViewAs; label: string; active: boolean }> = [
    { view: 'admin', label: 'Admin', active: viewAs === 'admin' },
    { view: 'visitor', label: 'Free visitor', active: viewAs === 'visitor' },
    { view: pack ? viewAs : 'buyer-25', label: 'Buyer', active: Boolean(pack) },
  ];
  const explanation = pack
    ? `What a buyer of the ${pack.pages}-page report sees after paying.`
    : viewAs === 'visitor'
      ? 'What a free visitor would see if reports were on sale. Today every visitor still gets the full report.'
      : 'You see everything. Scans start at 10 pages; raise it in Advanced options.';

  return (
    <section aria-label="Test mode" className="tile tile-lavender mb-4 flex flex-wrap items-center gap-x-5 gap-y-3 !py-4">
      <div className="min-w-0 flex-[1_1_320px]">
        <p className="flex items-center gap-2 text-[14px] font-semibold">
          <EyeOff className="h-4 w-4 flex-shrink-0" strokeWidth={1.8} aria-hidden="true" />
          Test mode, visible only to you
        </p>
        <p className="text-secondary text-foreground-muted" role="status">{explanation}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="View the site as">
        <span className="caps mr-1">View as</span>
        {options.map(option => (
          <button
            key={option.label}
            type="button"
            aria-pressed={option.active}
            onClick={() => setViewAs(option.view)}
            className="filter-pill"
          >
            {option.label}
          </button>
        ))}
      </div>
    </section>
  );
}
