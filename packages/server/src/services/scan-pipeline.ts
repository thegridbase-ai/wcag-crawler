import { ScanModel, type ScanConfig } from '../models/scan.model.js';
import { PageModel } from '../models/page.model.js';
import { crawlerService } from './crawler.service.js';
import { scannerService } from './scanner.service.js';
import { deduplicationService } from './deduplication.service.js';
import { reportService } from './report.service.js';
import type { ScanEventSink } from './scan-events.js';
import { logger } from '../utils/logger.js';
import { normalizeUrl } from '../utils/url.utils.js';
import { describeSkipReason } from '../utils/audit.utils.js';

/**
 * Runs the four scan phases (crawl, scan, deduplicate, report) for a scan row
 * that already exists. Shared by the HTTP server and the CLI. Always closes
 * both browsers, including on failure.
 */
export async function executeScan(
  scanId: string,
  rootUrl: string,
  config: ScanConfig,
  events: ScanEventSink,
): Promise<void> {
  try {
    await executeScanPhases(scanId, rootUrl, config, events);
  } finally {
    await Promise.allSettled([crawlerService.close(), scannerService.close()]);
  }
}

/** Stops the crawl or scan in progress; the running executeScan returns early. */
export function cancelActiveScan(): void {
  crawlerService.cancel();
  scannerService.cancel();
}

// A cancelled scan is marked 'failed' by whoever cancels it while executeScan
// is still running; later phases must not overwrite that status.
function wasCancelled(scanId: string): boolean {
  return ScanModel.findById(scanId)?.status === 'failed';
}

async function executeScanPhases(
  scanId: string,
  rootUrl: string,
  config: ScanConfig,
  events: ScanEventSink,
): Promise<void> {
  // Phase 1: Crawling
  ScanModel.updateStatus(scanId, 'crawling');
  events.to(scanId).emit('scan:status', { scanId, status: 'crawling' });

  await crawlerService.initialize(events);
  const discoveredUrls = await crawlerService.crawl(scanId, rootUrl, config);

  ScanModel.updateCounts(scanId, { total_pages: discoveredUrls.length });

  // Grab authenticated cookies before closing crawler
  const authCookies = crawlerService.getAuthCookies();

  // Close crawler browser before starting scanner to free memory
  await crawlerService.close();

  if (wasCancelled(scanId)) {
    logger.info('Scan aborted after crawl (cancelled)', { scanId });
    return;
  }

  // No auditable pages: fail with a clear reason instead of reporting a
  // meaningless "score 100" on an empty audit
  if (discoveredUrls.length === 0) {
    const skipped = PageModel.findByScanId(scanId).filter(p => p.status === 'skipped');
    const rootPage = skipped.find(p => p.url === normalizeUrl(rootUrl)) || skipped[0];
    let message = 'No auditable pages found: the root URL could not be crawled.';
    if (rootPage?.skip_reason) {
      message = `No auditable pages found: root URL was skipped — ${describeSkipReason(rootPage.skip_reason)}.`;
      if (rootPage.skip_reason === 'auth-gated') {
        message += ' If you have credentials, configure authentication under Advanced Options.';
      }
    }
    throw new Error(message);
  }

  // Phase 2: Scanning
  ScanModel.updateStatus(scanId, 'scanning');
  events.to(scanId).emit('scan:status', { scanId, status: 'scanning' });

  await scannerService.initialize(events);
  await scannerService.scanPages(scanId, config, authCookies.length > 0 ? authCookies : undefined);

  // Update scanned pages count
  const scannedCount = PageModel.countScannedByScanId(scanId);
  ScanModel.updateCounts(scanId, { scanned_pages: scannedCount });

  if (wasCancelled(scanId)) {
    await scannerService.close();
    logger.info('Scan aborted after scanning (cancelled)', { scanId });
    return;
  }

  // Phase 3: Analyzing (Deduplication)
  ScanModel.updateStatus(scanId, 'analyzing');
  events.to(scanId).emit('scan:status', { scanId, status: 'analyzing' });
  events.to(scanId).emit('scan:analyzing', { scanId, message: 'Running smart deduplication...' });

  await deduplicationService.analyze(scanId);

  // Calculate final score
  reportService.calculateAndUpdateScore(scanId);

  if (wasCancelled(scanId)) {
    await scannerService.close();
    logger.info('Scan aborted before completion (cancelled)', { scanId });
    return;
  }

  // Complete
  ScanModel.updateStatus(scanId, 'complete');
  const finalScan = ScanModel.findById(scanId);

  events.to(scanId).emit('scan:complete', {
    scanId,
    summary: {
      totalPages: finalScan?.total_pages,
      totalIssues: finalScan?.total_issues,
      score: finalScan?.score,
    },
  });

  // Cleanup
  await scannerService.close();

  logger.info('Scan complete', { scanId, score: finalScan?.score });
}
