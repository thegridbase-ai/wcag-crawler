import { chromium, Browser, BrowserContext, BrowserContextOptions, Cookie, Page as PlaywrightPage } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import type { ScanEventSink } from './scan-events.js';
import { ScanConfig } from '../models/scan.model.js';
import { PageModel, Page } from '../models/page.model.js';
import { IssueModel, IssueCreate } from '../models/issue.model.js';
import { detectRegionFromSelector, generateFingerprint, DomRegion } from '../utils/fingerprint.js';
import { resolveSkipReason } from '../utils/audit.utils.js';
import { logger } from '../utils/logger.js';
import { getEffectiveBrowserConcurrency } from '../utils/resource-limits.js';
import { containerMemoryPressure, watchContainerMemory } from '../utils/container-memory.js';
import { createBrowserNetworkGuard } from '../auth/network-policy.js';
import { publicNetworkProxy } from '../auth/public-network-proxy.js';
import { redactCredentialText, redactUrlCredentials } from '../entitlements/redaction.js';
import { axeTagsFor, resolveTarget, type WcagTarget } from '../standards/scope.js';
import { criterionFromTag, tagFromCriterion } from '../standards/wcag-criteria.js';
import { runDeepChecks, type DeepCheckResult, type ReviewItem } from '../checks/deep-checks.js';
import { PageCheckModel, type PageCheckData } from '../models/page-check.model.js';

/** Pages that get the simulated screen reader pass (it is slower and only a preview). */
const READING_ORDER_PAGE_LIMIT = 10;
const DEEP_CHECK_TIMEOUT_MS = 50000;
// Shares of the container memory limit. Above the first, the browser is
// restarted before the next page; above the second, a page gets axe only.
const RESTART_BROWSER_AT = 0.6;
const SKIP_DEEP_CHECKS_AT = 0.7;
// A page can still climb fast (a keyboard walk on a long page went from 70%
// to the limit in about two seconds), so a watcher closes its tab first.
// Closing it during the deep checks keeps the page's axe-core results, so
// that happens sooner; heavy pages briefly reach about 87% in axe-core and
// finish, and closing them there loses the whole page.
const CLOSE_PAGE_DURING_DEEP_CHECKS_AT = 0.82;
const CLOSE_PAGE_AT = 0.9;

function launchBrowser(): Promise<Browser> {
  return chromium.launch({
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--force-webrtc-ip-handling-policy=disable_non_proxied_udp',
    ],
  });
}

interface AxeResultGroup {
  id: string;
  help: string;
  helpUrl: string;
  tags: string[];
  nodes: Array<{ target: unknown[]; html: string }>;
}

function criteriaOf(tags: string[]): string[] {
  return [...new Set(tags.map(criterionFromTag).filter((id): id is string => id !== null))];
}

interface AxeViolation {
  id: string;
  description: string;
  help: string;
  helpUrl: string;
  impact: 'critical' | 'serious' | 'moderate' | 'minor';
  tags: string[];
  nodes: Array<{
    target: string[];
    html: string;
    failureSummary?: string;
  }>;
}

export class ScannerService {
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private contextOptions: BrowserContextOptions = {};
  private cookies: Cookie[] | undefined;
  private io: ScanEventSink | null = null;
  private scanId: string = '';
  private config: ScanConfig | null = null;
  private isCancelled: boolean = false;
  private target: WcagTarget = { version: '2.1', level: 'AA' };
  private readingOrderBudget = 0;

  async initialize(io: ScanEventSink): Promise<void> {
    this.io = io;
    this.browser = await launchBrowser();
    logger.info('Scanner browser launched');
  }

  async scanPages(scanId: string, config: ScanConfig, cookies?: Cookie[]): Promise<void> {
    if (!this.browser) {
      throw new Error('Browser not initialized. Call initialize() first.');
    }

    this.scanId = scanId;
    this.config = config;
    this.isCancelled = false;
    this.target = resolveTarget(config);
    this.readingOrderBudget = READING_ORDER_PAGE_LIMIT;

    const contextOptions: BrowserContextOptions = {
      viewport: config.viewport,
      userAgent: 'A11yCrawler/1.0 (WCAG Accessibility Scanner)',
      serviceWorkers: 'block',
    };

    // Set HTTP Basic Auth credentials if configured
    if (config.authentication?.authType === 'basic') {
      contextOptions.httpCredentials = {
        username: config.authentication.username,
        password: config.authentication.password,
      };
      logger.info('HTTP Basic Auth credentials configured for scanner');
    }

    if (config.entitlementTier !== 'admin') {
      contextOptions.proxy = { server: await publicNetworkProxy.url() };
    }

    this.contextOptions = contextOptions;
    this.cookies = cookies;
    this.context = await this.openContext();
    if (cookies && cookies.length > 0) {
      logger.info('Injected authentication cookies into scanner context', { count: cookies.length });
    }

    const pages = PageModel.findByScanId(scanId).filter(p => p.status === 'pending');
    const totalPages = pages.length;
    let scannedCount = 0;
    const concurrency = getEffectiveBrowserConcurrency(config.concurrency);

    if (concurrency !== config.concurrency) {
      logger.info('Scanner concurrency limited by server resources', {
        requested: config.concurrency,
        effective: concurrency,
      });
    }

    // Process pages in batches
    for (let i = 0; i < pages.length && !this.isCancelled; i += concurrency) {
      if (i > 0) await this.relieveMemoryPressure();
      const batch = pages.slice(i, i + concurrency);
      const finished = await Promise.all(batch.map(page => this.scanPage(page)));
      // A page usually fails because the browser was slow or short of memory, so it gets one more try in a fresh one.
      for (const page of batch.filter((_, index) => !finished[index])) {
        if (this.isCancelled) break;
        await this.restartBrowser();
        await this.scanPage(page, true);
      }

      scannedCount += batch.length;
      const percentage = Math.round((scannedCount / totalPages) * 100);

      this.io?.to(scanId).emit('scan:progress', {
        scanId,
        scannedPages: scannedCount,
        totalPages,
        percentage,
      });

      // Rate limiting between batches
      if (i + concurrency < pages.length && config.delay > 0) {
        await this.delay(config.delay);
      }
    }

    await this.context.close();
    this.context = null;

    logger.info(`Scan complete: ${scannedCount} pages scanned`, { scanId });
  }

  /** A browser context with the scan's options, network guard and login cookies. */
  private async openContext(): Promise<BrowserContext> {
    const context = await this.browser!.newContext(this.contextOptions);
    if (this.config?.entitlementTier !== 'admin') {
      await context.route('**/*', createBrowserNetworkGuard());
    }
    if (this.cookies && this.cookies.length > 0) {
      await context.addCookies(this.cookies);
    }
    return context;
  }

  /**
   * A small host (Render Free has 512 MB for the server and the browser) is
   * restarted when the container runs out of memory, which loses every scan.
   * Restarting the browser between pages returns what earlier pages left
   * behind.
   */
  private async relieveMemoryPressure(): Promise<void> {
    const pressure = containerMemoryPressure();
    const crashed = !this.browser?.isConnected();
    if (!crashed && (pressure === null || pressure < RESTART_BROWSER_AT)) return;
    logger.warn(crashed ? 'The scanner browser is gone, starting a new one' : 'Memory is high, restarting the scanner browser', {
      usedPercent: Math.round((pressure ?? 0) * 100),
    });
    await this.restartBrowser();
  }

  private async restartBrowser(): Promise<void> {
    await this.context?.close().catch(() => {});
    await this.browser?.close().catch(() => {});
    this.browser = await launchBrowser();
    this.context = await this.openContext();
    logger.info('Scanner browser restarted', { usedPercent: Math.round((containerMemoryPressure() ?? 0) * 100) });
  }

  /** Returns false when the page failed and is worth another try. */
  private async scanPage(page: Page, lastTry = false): Promise<boolean> {
    const playwrightPage = await this.context!.newPage();
    const safePageUrl = redactUrlCredentials(page.url);
    // Per-page timeout: skip page if it takes too long
    playwrightPage.setDefaultTimeout(30000);
    playwrightPage.setDefaultNavigationTimeout(30000);

    this.io?.to(this.scanId).emit('scan:page:start', {
      scanId: this.scanId,
      url: safePageUrl,
    });

    // Losing this tab is better than the host restarting the whole server.
    const memory = { phase: 'loading', closedAt: null as number | null };
    const closeAt = () => (memory.phase === 'the deep checks' ? CLOSE_PAGE_DURING_DEEP_CHECKS_AT : CLOSE_PAGE_AT);
    const stopWatching = watchContainerMemory(closeAt, pressure => {
      memory.closedAt = Math.round(pressure * 100);
      logger.warn(`Closing ${safePageUrl}: memory reached ${memory.closedAt}% during ${memory.phase}`);
      playwrightPage.close().catch(() => {});
    });

    try {
      PageModel.updateStatus(page.id, 'scanning');

      const response = await playwrightPage.goto(page.url, {
        waitUntil: 'domcontentloaded',
        timeout: 30000,
      });

      // Guard again at scan time: the response can differ from crawl time
      // (expired session, rate limiting). Never run axe on a non-2xx or
      // non-HTML response.
      const httpStatus = response?.status() || 0;
      const headers = response?.headers() || {};
      const contentType = headers['content-type'] || '';
      const skipReason = resolveSkipReason({ httpStatus, headers, contentType });
      if (skipReason) {
        logger.info(`Skipping non-auditable page at scan time: ${safePageUrl}`, { httpStatus, skipReason, contentType });
        PageModel.updateStatus(page.id, 'skipped', { http_status: httpStatus, skip_reason: skipReason });
        this.io?.to(this.scanId).emit('scan:page:skipped', {
          scanId: this.scanId,
          url: safePageUrl,
          reason: skipReason,
          httpStatus,
        });
        await playwrightPage.close();
        return true;
      }

      // Give page a moment to finish loading dynamic content
      await playwrightPage.waitForTimeout(1000);

      // Wait for custom selector if specified
      if (this.config?.waitForSelector) {
        await playwrightPage.waitForSelector(this.config.waitForSelector, { timeout: 5000 }).catch(() => {});
      }

      // Run axe-core with the rules for the selected WCAG version and level
      // (e.g. 2.2 AA runs wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22a, wcag22aa).
      const wcagTags = axeTagsFor(this.target);
      memory.phase = 'axe-core';

      const results = await Promise.race([
        new AxeBuilder({ page: playwrightPage })
          // Passing and inapplicable rules keep one node each instead of every
          // element: on a large page that is most of the result, and only the
          // rule (criterion) is used. options() replaces the whole options
          // object, so it must come before withTags().
          .options({ resultTypes: ['violations', 'incomplete'] })
          .withTags(wcagTags)
          .analyze(),
        this.delay(60000).then(() => { throw new Error('axe-core analysis timed out after 60s'); }),
      ]);

      // Extract region fingerprints with timeout
      const regionsFingerprint = await Promise.race([
        this.extractRegionFingerprints(playwrightPage),
        this.delay(10000).then(() => ({} as Record<DomRegion, string>)),
      ]);

      // Process violations
      const issues: IssueCreate[] = [];
      for (const violation of results.violations as AxeViolation[]) {
        for (const node of violation.nodes) {
          const targetSelector = node.target.join(' ');
          const domRegion = detectRegionFromSelector(targetSelector);
          const regionFingerprint = regionsFingerprint[domRegion] || undefined;

          issues.push({
            scan_id: this.scanId,
            page_id: page.id,
            axe_rule_id: violation.id,
            description: violation.description,
            help: violation.help,
            help_url: violation.helpUrl,
            impact: violation.impact,
            wcag_tags: violation.tags.filter(t => t.startsWith('wcag')),
            target_selector: targetSelector,
            html_snippet: node.html.substring(0, 500),
            dom_region: domRegion,
            region_fingerprint: regionFingerprint,
            failure_summary: node.failureSummary,
          });
        }
      }

      // Checks beyond axe-core: keyboard walk, focus, reflow, text spacing, autocomplete, field contrast.
      let deep: DeepCheckResult | null = null;
      const pressure = containerMemoryPressure();
      const lowMemory = pressure !== null && pressure >= SKIP_DEEP_CHECKS_AT;
      if (this.config?.deepChecks !== false && lowMemory) {
        logger.warn(`Skipping deep checks on ${safePageUrl}: memory is low`, { usedPercent: Math.round(pressure * 100) });
      }
      if (this.config?.deepChecks !== false && !lowMemory) {
        memory.phase = 'the deep checks';
        const readingOrder = this.readingOrderBudget > 0;
        if (readingOrder) this.readingOrderBudget--;
        deep = await Promise.race([
          runDeepChecks(playwrightPage, { target: this.target, readingOrder }),
          this.delay(DEEP_CHECK_TIMEOUT_MS).then(() => null),
        ]).catch(error => {
          logger.warn(`Deep checks failed on ${safePageUrl}`, { error: redactCredentialText((error as Error).message) });
          return null;
        });
        for (const f of deep?.findings ?? []) {
          const domRegion = detectRegionFromSelector(f.target.selector);
          issues.push({
            scan_id: this.scanId,
            page_id: page.id,
            axe_rule_id: f.ruleId,
            description: f.description,
            help: f.help,
            help_url: f.helpUrl,
            impact: f.impact,
            wcag_tags: [tagFromCriterion(f.criterion)],
            target_selector: f.target.selector,
            html_snippet: f.target.html.substring(0, 500),
            dom_region: domRegion,
            region_fingerprint: regionsFingerprint[domRegion] || undefined,
            failure_summary: f.failureSummary,
          });
        }
      }

      PageCheckModel.upsert(page.id, this.scanId, this.buildPageCheckData(results, deep));

      // Save issues to database
      if (issues.length > 0) {
        IssueModel.createMany(issues);
      }

      // Update page status
      PageModel.updateStatus(page.id, 'complete');
      PageModel.updateIssueCounts(page.id, issues.length, issues.filter(i => i.dom_region === 'main' || i.dom_region === 'unknown').length);
      PageModel.updateRegionsFingerprint(page.id, regionsFingerprint);

      this.io?.to(this.scanId).emit('scan:page:complete', {
        scanId: this.scanId,
        url: safePageUrl,
        issueCount: issues.length,
      });

      logger.info(`Scanned: ${safePageUrl}`, { issueCount: issues.length });

      return true;
    } catch (error) {
      const safeError = memory.closedAt !== null
        ? `The page needed more memory than the scanner has, so it was closed during ${memory.phase}.`
        : redactCredentialText((error as Error).message);
      if (!lastTry && !this.isCancelled) {
        logger.warn(`Trying ${safePageUrl} again in a fresh browser`, { error: safeError });
        return false;
      }
      logger.error(`Failed to scan: ${safePageUrl}`, { error: safeError });

      PageModel.updateStatus(page.id, 'error');

      this.io?.to(this.scanId).emit('scan:page:error', {
        scanId: this.scanId,
        url: safePageUrl,
        error: safeError,
      });

      return true;
    } finally {
      stopWatching();
      await playwrightPage.close();
    }
  }

  private async extractRegionFingerprints(page: PlaywrightPage): Promise<Record<DomRegion, string>> {
    const fingerprints = await page.evaluate(() => {
      const regions: Record<string, string> = {};

      const regionSelectors: Record<string, string[]> = {
        header: ['header', '[role="banner"]'],
        nav: ['nav', '[role="navigation"]'],
        footer: ['footer', '[role="contentinfo"]'],
        aside: ['aside', '[role="complementary"]'],
        main: ['main', '[role="main"]'],
        body: ['body'],
      };

      for (const [regionName, selectors] of Object.entries(regionSelectors)) {
        for (const selector of selectors) {
          const element = document.querySelector(selector);
          if (element) {
            // Get simplified structure (remove text content)
            const clone = element.cloneNode(true) as Element;
            const textNodes = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
            const nodesToRemove: Node[] = [];
            while (textNodes.nextNode()) {
              nodesToRemove.push(textNodes.currentNode);
            }
            nodesToRemove.forEach(node => node.parentNode?.removeChild(node));

            // Remove volatile attributes (including URL-referencing attrs that differ between duplicate pages)
            clone.querySelectorAll('*').forEach(el => {
              el.removeAttribute('id');
              el.removeAttribute('style');
              el.removeAttribute('value');
              el.removeAttribute('action');
              el.removeAttribute('href');
              el.removeAttribute('src');
              Array.from(el.attributes).forEach(attr => {
                if (attr.name.startsWith('data-')) {
                  el.removeAttribute(attr.name);
                }
              });
            });

            regions[regionName] = clone.outerHTML;
            break;
          }
        }
      }

      return regions;
    });

    // Generate SHA-256 hashes
    const result: Record<string, string> = {};
    for (const [region, html] of Object.entries(fingerprints)) {
      result[region] = generateFingerprint(html);
    }

    return result as Record<DomRegion, string>;
  }

  private buildPageCheckData(
    results: { passes: unknown[]; incomplete: unknown[]; inapplicable: unknown[] },
    deep: DeepCheckResult | null,
  ): PageCheckData {
    const passes = results.passes as AxeResultGroup[];
    const incomplete = results.incomplete as AxeResultGroup[];
    const inapplicable = results.inapplicable as AxeResultGroup[];
    const axeReviews: ReviewItem[] = incomplete
      .filter(group => criteriaOf(group.tags).length > 0)
      .map(group => ({
        source: 'axe',
        ruleId: group.id,
        criteria: criteriaOf(group.tags),
        message: group.help,
        helpUrl: group.helpUrl,
        count: group.nodes.length,
        samples: group.nodes.slice(0, 3).map(node => ({
          selector: node.target.map(String).join(' '),
          html: (node.html || '').substring(0, 300),
          label: '',
        })),
      }));
    return {
      ran: ['axe', ...(deep?.ran ?? [])],
      axePassed: [...new Set(passes.flatMap(group => criteriaOf(group.tags)))],
      axeInapplicable: [...new Set(inapplicable.flatMap(group => criteriaOf(group.tags)))],
      reviews: [...axeReviews, ...(deep?.reviews ?? [])],
      inventory: deep?.inventory ?? null,
      keyboard: deep?.keyboard ?? null,
      reflow: deep?.reflow ?? null,
      readingOrder: deep?.readingOrder ?? null,
    };
  }

  cancel(): void {
    this.isCancelled = true;
    logger.info('Scan cancelled', { scanId: this.scanId });
  }

  async close(): Promise<void> {
    if (this.context) {
      await this.context.close();
    }
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
    logger.info('Scanner browser closed');
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export const scannerService = new ScannerService();
