import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { scanStorage } from '../../lib/storage';

export function ScanUnavailable({ scanId }: { scanId: string }) {
  const url = scanStorage.getAll().find(scan => scan.id === scanId)?.url;
  const host = (() => {
    try {
      return url ? new URL(url).hostname : null;
    } catch {
      return url ?? null;
    }
  })();

  return (
    <div className="tile" role="alert">
      <h2 className="text-section-heading">This scan is no longer available</h2>
      <p className="mt-2 max-w-2xl text-foreground-muted">
        The scanner keeps scans only until it restarts, so this one was probably cleared by a restart. It
        may also have been started in another browser. Run it again to get a fresh report.
      </p>
      <Link to="/" state={url ? { url } : undefined} className="btn btn-accent mt-4 inline-flex">
        <RefreshCw className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
        {host ? `Scan ${host} again` : 'Start a new scan'}
      </Link>
    </div>
  );
}
