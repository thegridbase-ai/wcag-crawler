import { create } from 'zustand';
import { laterStatus, mergePages, type ScanStatus } from '../lib/scan-progress';
import type { PageSummary, Scan, ScanConfig } from '../types';

interface ScanSnapshot extends Pick<Scan, 'root_url' | 'status' | 'config' | 'started_at' | 'error_message'> {
  pages?: PageSummary[];
}

interface ScanState {
  rootUrl: string | null;
  config: ScanConfig | null;
  startedAt: string | null;
  /** null until the server has answered once. */
  status: ScanStatus | null;
  errorMessage: string | null;
  pages: PageSummary[];

  sync: (scan: ScanSnapshot) => void;
  updateStatus: (status: ScanStatus, errorMessage?: string) => void;
  addPage: (page: PageSummary) => void;
  updatePage: (url: string, change: Partial<PageSummary>) => void;
  reset: () => void;
}

const EMPTY = { rootUrl: null, config: null, startedAt: null, status: null, errorMessage: null, pages: [] };

export const useScanStore = create<ScanState>((set) => ({
  ...EMPTY,

  sync: (scan) =>
    set((state) => ({
      rootUrl: scan.root_url,
      config: scan.config,
      startedAt: scan.started_at,
      status: laterStatus(state.status, scan.status),
      errorMessage: scan.error_message ?? state.errorMessage,
      pages: mergePages(state.pages, scan.pages ?? []),
    })),

  updateStatus: (status, errorMessage) =>
    set((state) => ({ status: laterStatus(state.status, status), errorMessage: errorMessage ?? state.errorMessage })),

  addPage: (page) =>
    set((state) => ({ pages: mergePages(state.pages, [page]) })),

  updatePage: (url, change) =>
    set((state) => ({ pages: state.pages.map((page) => (page.url === url ? { ...page, ...change } : page)) })),

  reset: () => set(EMPTY),
}));
