import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { scanApi } from '../lib/api';
import type { ScanStatus } from '../lib/scan-progress';
import { useScanStore } from '../stores/scanStore';
import type { CrawlPageFoundEvent, PageSummary, ScanPageCompleteEvent } from '../types';
import { useSocket } from './useSocket';

const POLL_MS = 5000;

const isFinished = (status: ScanStatus | null) => status === 'complete' || status === 'failed';

/**
 * Follows one scan. Live events keep the screen moving; a regular server
 * snapshot fills in whatever was missed before joining, after a reload or
 * while the connection was down.
 */
export function useScanProgress(scanId: string | undefined) {
  const { joinScan, leaveScan, onEvent } = useSocket();
  const [missing, setMissing] = useState(false);
  const [offline, setOffline] = useState(false);
  const [signIn, setSignIn] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    if (!scanId) return;
    const { sync, updateStatus, addPage, updatePage, reset } = useScanStore.getState();
    let active = true;
    let gone = false;

    const refresh = async () => {
      try {
        const scan = await scanApi.get(scanId);
        if (!active) return;
        setOffline(false);
        sync(scan);
      } catch (error) {
        if (!active) return;
        // A 404 means the server no longer has the scan (it restarted, or the
        // scan belongs to another browser); any other error is retried.
        gone = isAxiosError(error) && error.response?.status === 404;
        setMissing(gone);
        setOffline(!gone);
      }
    };

    const on = <T extends object>(event: string, handle: (data: T) => void) =>
      onEvent<T & { scanId?: string }>(event, (data) => {
        if (!data.scanId || data.scanId === scanId) handle(data);
      });
    const page = (url: string, change: Partial<PageSummary>): PageSummary =>
      ({ id: url, url, title: null, status: 'pending', issueCount: 0, ...change });

    joinScan(scanId);
    const cleanups = [
      on<{ status: ScanStatus; error?: string }>('scan:status', (data) => updateStatus(data.status, data.error)),
      on<{ error: string }>('scan:error', (data) => updateStatus('failed', data.error)),
      on('scan:complete', () => updateStatus('complete')),
      on<CrawlPageFoundEvent>('crawl:page:found', (data) => addPage(page(data.url, { title: data.title }))),
      on<{ url: string; reason: string }>('crawl:page:skipped', (data) =>
        addPage(page(data.url, { status: 'skipped', skipReason: data.reason }))),
      on<{ url: string }>('scan:page:start', (data) => updatePage(data.url, { status: 'scanning' })),
      on<{ url: string; reason: string }>('scan:page:skipped', (data) =>
        updatePage(data.url, { status: 'skipped', skipReason: data.reason })),
      on<ScanPageCompleteEvent>('scan:page:complete', (data) =>
        updatePage(data.url, { status: 'complete', issueCount: data.issueCount })),
      on<{ url: string }>('scan:page:error', (data) => updatePage(data.url, { status: 'error' })),
      on<{ success: boolean; message: string }>('scan:auth', setSignIn),
    ];

    void refresh();
    const interval = setInterval(() => {
      if (!gone && !isFinished(useScanStore.getState().status)) void refresh();
    }, POLL_MS);

    return () => {
      active = false;
      clearInterval(interval);
      cleanups.forEach((cleanup) => cleanup());
      leaveScan(scanId);
      reset();
      setMissing(false);
      setOffline(false);
      setSignIn(null);
    };
  }, [scanId, joinScan, leaveScan, onEvent]);

  return { missing, offline, signIn };
}
