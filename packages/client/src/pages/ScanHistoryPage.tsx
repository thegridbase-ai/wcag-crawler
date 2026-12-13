import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, ExternalLink, Loader2 } from 'lucide-react';
import { scanApi } from '../lib/api';
import { scanStorage } from '../lib/storage';
import { EmptyState } from '../components/common/EmptyState';
import type { Scan } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function ScanHistoryPage() {
  useDocumentTitle('Scan history');
  const { state } = useAuth();
  const [scans, setScans] = useState<Scan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const request = state.authenticated
      ? scanApi.list(100)
      : Promise.allSettled(scanStorage.getIds().map(id => scanApi.get(id)))
          .then(results => results
            .filter((result): result is PromiseFulfilledResult<Scan> => result.status === 'fulfilled')
            .map(result => result.value));

    request
      .then((data) => {
        if (active) setScans(Array.isArray(data) ? data : []);
      })
      .catch(console.error)
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [state.authenticated]);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this scan?')) return;

    try {
      await scanApi.delete(id);
      scanStorage.remove(id);
      setScans(scans.filter((s) => s.id !== id));
    } catch {
      scanStorage.remove(id);
      setScans(scans.filter((s) => s.id !== id));
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="tile flex h-96 items-center justify-center" role="status">
        <Loader2 className="spin h-6 w-6 text-foreground-muted" strokeWidth={1.8} aria-hidden="true" />
        <span className="sr-only">Loading scans</span>
      </div>
    );
  }

  return (
    <section className="tile" aria-labelledby="history-heading">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h1 id="history-heading" className="text-section-heading">Scan History</h1>
        {scans.length > 0 && <span className="text-meta text-foreground-muted">{scans.length} scans</span>}
      </div>

      {scans.length === 0 ? (
        <EmptyState
          icon={<ExternalLink className="h-6 w-6" strokeWidth={1.8} />}
          title="No scans yet"
          description="Start a new scan to see your history here."
          action={
            <Link to="/" className="btn btn-accent">
              Start New Scan
            </Link>
          }
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {scans.map((scan) => {
            const href = scan.status === 'complete' ? `/scans/${scan.id}/report` : `/scans/${scan.id}/progress`;
            const tone = scan.status === 'complete' ? 'tone-success' : scan.status === 'failed' ? 'tone-urgent' : 'tone-violet';
            return (
              <li key={scan.id} className="row items-center">
                <span className="icon-disc">
                  {scan.status === 'complete' && scan.score !== null
                    ? <span className="text-[12px] font-bold text-ink">{scan.score}</span>
                    : <ExternalLink className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />}
                </span>
                <div className="min-w-0 flex-1">
                  <Link to={href} className="row-title block wrap-anywhere hover:text-link">
                    {scan.root_url}
                  </Link>
                  <span className={`tag mt-1 capitalize sm:hidden ${tone}`}>{scan.status}</span>
                  <p className="text-secondary text-foreground-muted">
                    {scan.status === 'complete' && scan.score !== null ? `Score ${scan.score} · ` : ''}
                    {scan.total_pages} pages · {scan.total_issues || 0} issues · {formatDate(scan.created_at)}
                  </p>
                </div>
                <span className={`tag hidden capitalize sm:inline-flex ${tone}`}>{scan.status}</span>
                <button
                  type="button"
                  onClick={() => handleDelete(scan.id)}
                  className="btn-icon"
                  aria-label={`Delete scan of ${scan.root_url}`}
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
