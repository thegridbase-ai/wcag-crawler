import { useEffect } from 'react';
import { isAxiosError } from 'axios';
import { useNavigate, useParams } from 'react-router-dom';
import { Lock, Unlock } from 'lucide-react';
import { ScanFailed } from '../components/scan/ScanFailed';
import { ScanPages } from '../components/scan/ScanPages';
import { scanHeading, ScanStatusTile } from '../components/scan/ScanStatusTile';
import { ScanUnavailable } from '../components/scan/ScanUnavailable';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useScanProgress } from '../hooks/useScanProgress';
import { scanApi } from '../lib/api';
import { progressOf } from '../lib/scan-progress';
import { useScanStore } from '../stores/scanStore';

export function ScanProgressPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { missing, offline, signIn } = useScanProgress(id);
  const { status, rootUrl, startedAt, config, errorMessage, pages } = useScanStore();
  const progress = progressOf(pages);
  const heading = missing ? 'Scan not found' : scanHeading(status, rootUrl);
  useDocumentTitle(!missing && status === 'scanning' ? `${progress.done}/${progress.testable} ${heading}` : heading);

  useEffect(() => {
    if (status !== 'complete' || !id) return;
    const timer = setTimeout(() => navigate(`/scans/${id}/report`, { replace: true }), 1000);
    return () => clearTimeout(timer);
  }, [status, id, navigate]);

  if (!id) return null;
  if (missing) return <ScanUnavailable scanId={id} />;
  if (status === 'failed') return <ScanFailed rootUrl={rootUrl} message={errorMessage} />;

  const handleStop = async () => {
    try {
      await scanApi.cancel(id);
    } catch (error) {
      // 409: it finished on its own in the meantime, and the next update shows how.
      if (isAxiosError(error) && error.response?.status === 409) return;
      throw error;
    }
    navigate('/', { state: rootUrl ? { url: rootUrl } : undefined });
  };

  return (
    <div className="flex flex-col gap-4">
      <ScanStatusTile
        status={status}
        rootUrl={rootUrl}
        startedAt={startedAt}
        config={config}
        progress={progress}
        offline={offline}
        onStop={handleStop}
      />
      {signIn && (
        <p className={`flex items-center gap-3 rounded-inset px-4 py-3.5 font-semibold ${signIn.success ? 'tone-success' : 'tone-urgent'}`}>
          {signIn.success ? <Unlock className="h-4 w-4" aria-hidden="true" /> : <Lock className="h-4 w-4" aria-hidden="true" />}
          {signIn.message}
        </p>
      )}
      <ScanPages pages={pages} progress={progress} status={status} />
    </div>
  );
}
