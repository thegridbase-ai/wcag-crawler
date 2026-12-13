import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, XCircle, Shield } from 'lucide-react';
import { CrawlProgress } from '../components/scan/CrawlProgress';
import { useSocket } from '../hooks/useSocket';
import { useScanStore } from '../stores/scanStore';
import { scanApi } from '../lib/api';
import type { ScanCompleteEvent, ScanConfig } from '../types';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function ScanProgressPage() {
  useDocumentTitle('Scan in progress');
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { onEvent } = useSocket();
  const { status, reset, updateStatus, setError } = useScanStore();
  const [config, setConfig] = useState<ScanConfig | null>(null);

  useEffect(() => {
    if (!id) return;

    const syncFromApi = (scan: { status: string; error_message?: string | null; config?: ScanConfig }) => {
      if (scan.config) setConfig(scan.config);
      if (scan.status === 'complete') {
        navigate(`/scans/${id}/report`, { replace: true });
      } else if (scan.status === 'failed') {
        updateStatus('failed');
        setError(scan.error_message || null);
      }
    };

    // Check if scan already finished (a fast failure can happen before the
    // socket room is joined, so events alone are not enough)
    scanApi.get(id).then(syncFromApi).catch(() => {});

    // Polling fallback in case a status event is missed (e.g. reconnect)
    const interval = setInterval(() => {
      const current = useScanStore.getState().status;
      if (current === 'complete' || current === 'failed') return;
      scanApi.get(id).then(syncFromApi).catch(() => {});
    }, 10000);

    // Listen for completion
    const cleanup = onEvent<ScanCompleteEvent>('scan:complete', (data) => {
      if (data.scanId === id) {
        setTimeout(() => {
          navigate(`/scans/${id}/report`);
        }, 1500);
      }
    });

    return () => {
      clearInterval(interval);
      cleanup();
      reset();
    };
  }, [id]);

  const handleCancel = async () => {
    if (!id) return;
    try {
      await scanApi.cancel(id);
      navigate('/');
    } catch (error) {
      console.error('Failed to cancel scan:', error);
    }
  };

  if (!id) return null;

  return (
    <div className="flex flex-col gap-4">
      <div className="tile flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => navigate('/')} className="btn-icon" aria-label="Back to home">
          <ArrowLeft className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-[1_1_240px]">
          <h1 className="text-section-heading">Scan in progress</h1>
          <p className="mt-1 flex flex-wrap gap-2">
            <span className="tag tone-neutral">
              <Shield className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
              WCAG {config?.wcagVersion ?? '2.1'} {config?.wcagLevel ?? 'AA'}
            </span>
            {config?.deepChecks !== false && <span className="tag tone-violet">Keyboard, reflow &amp; focus tests</span>}
          </p>
        </div>
        {status !== 'complete' && status !== 'failed' && (
          <button type="button" onClick={handleCancel} className="btn btn-line">
            <XCircle className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
            Cancel scan
          </button>
        )}
      </div>

      <CrawlProgress scanId={id} />
    </div>
  );
}
