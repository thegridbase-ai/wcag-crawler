import { chromium, Browser, BrowserContext, Cookie } from 'playwright';
import type { ScanEventSink } from './scan-events.js';
import { ScanConfig } from '../models/scan.model.js';
import { PageModel } from '../models/page.model.js';
import { normalizeUrl, isLocalhostUrl, isSameOrigin, isSameSite, shouldSkipUrl, resolveUrl, getUrlPattern } from '../utils/url.utils.js';
import { resolveSkipReason, isErrorPageSignature, type SkipReason } from '../utils/audit.utils.js';
import { ALLOW_ALL, parseRobots, type RobotsRules } from '../utils/robots.js';
import { logger } from '../utils/logger.js';
import { getEffectiveBrowserConcurrency } from '../utils/resource-limits.js';
import { nextBatchSize } from '../utils/crawl-limit.js';
import { redactCredentialText, redactUrlCredentials } from '../entitlements/redaction.js';
import { createBrowserNetworkGuard } from '../auth/network-policy.js';
import { publicNetworkProxy } from '../auth/public-network-proxy.js';

interface CrawlResult {
  url: string;
  title: string | null;
  httpStatus: number;
  loadTimeMs: number;
  links: string[];
}

/** Disallowed links listed in the report; a site that disallows everything would otherwise fill it. */
const MAX_ROBOTS_SKIPS_LISTED = 25;

export class CrawlerService {
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private visited: Set<string> = new Set();
  private queue: Array<{ url: string; depth: number; sourceUrl?: string }> = [];
  private io: ScanEventSink | null = null;
  private scanId: string = '';
  private config: ScanConfig | null = null;
  private rootOrigin: string = '';
  private robots: RobotsRules = ALLOW_ALL;
  private robotsSkips = 0;
  private isCancelled: boolean = false;
  private patternCounts: Map<string, number> = new Map();
  private readonly MAX_URLS_PER_PATTERN = 3;
  private authCookies: Cookie[] = [];

  async initialize(io: ScanEventSink): Promise<void> {
    this.io = io;
    this.browser = await chromium.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--force-webrtc-ip-handling-policy=disable_non_proxied_udp',
      ],
    });
    logger.info('Playwright browser launched');
  }

  async crawl(scanId: string, rootUrl: string, config: ScanConfig): Promise<string[]> {
    if (!this.browser) {
      throw new Error('Browser not initialized. Call initialize() first.');
    }

    this.scanId = scanId;
    this.config = config;
    this.visited.clear();
    this.queue = [];
    this.patternCounts.clear();
    this.robots = ALLOW_ALL;
    this.robotsSkips = 0;
    this.isCancelled = false;

    const normalizedRoot = normalizeUrl(rootUrl);
    this.rootOrigin = new URL(normalizedRoot).origin;

    const contextOptions: {
      viewport: { width: number; height: number };
      userAgent: string;
      httpCredentials?: { username: string; password: string };
      proxy?: { server: string };
      serviceWorkers: 'block';
    } = {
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
      logger.info('HTTP Basic Auth credentials configured for crawler');
    }

    if (config.entitlementTier !== 'admin') {
      contextOptions.proxy = { server: await publicNetworkProxy.url() };
    }

    this.context = await this.browser.newContext(contextOptions);
    if (config.entitlementTier !== 'admin') {
      await this.context.route('**/*', createBrowserNetworkGuard());
    }
    // Set default navigation timeout to prevent hanging
    this.context.setDefaultNavigationTimeout(30000);
    this.context.setDefaultTimeout(30000);

    // Perform form-based login if authentication is configured
    if (config.authentication?.authType === 'form') {
      await this.performLogin(config.authentication);
    }

    this.queue.push({ url: normalizedRoot, depth: 0 });
    const discoveredUrls: string[] = [];
    const concurrency = getEffectiveBrowserConcurrency(config.concurrency);

    if (concurrency !== config.concurrency) {
      logger.info('Crawler concurrency limited by server resources', {
        requested: config.concurrency,
        effective: concurrency,
      });
    }

    // Attempted-page budget, reserved atomically per batch so a concurrent
    // batch never overshoots maxPages. Independent of `visited`, which also
    // grows with redirect aliases and would miscount the reservation.
    let attempted = 0;

    while (!this.isCancelled) {
      const batchSize = nextBatchSize(this.queue.length, concurrency, attempted, config.maxPages);
      if (batchSize === 0) break;

      const batch = this.queue.splice(0, batchSize);
      // Reserve the budget before launching so overlapping work cannot exceed it.
      attempted += batch.length;
      const results = await Promise.all(
        batch.map(item => this.crawlPage(item.url, item.depth, item.sourceUrl))
      );

      // The start page is the first batch. Its redirect decides the origin, and
      // robots.txt applies to the links found from here on.
      if (attempted === 1 && results[0]) this.robots = await this.loadRobots(config);

      for (let i = 0; i < results.length; i++) {
        const result = results[i];
        if (result) {
          discoveredUrls.push(result.url);
          this.processLinks(result.links, result.url, batch[i]?.depth ?? 0);
        }
      }

      // Rate limiting
      if (this.queue.length > 0 && config.delay > 0) {
        await this.delay(config.delay);
      }
    }

    // Save cookies before closing so scanner can reuse the authenticated session
    this.authCookies = await this.context.cookies();

    await this.context.close();
    this.context = null;

    logger.info(`Crawl complete: ${discoveredUrls.length} pages discovered`, { scanId });
    return discoveredUrls;
  }

  private async crawlPage(url: string, depth: number, sourceUrl?: string): Promise<CrawlResult | null> {
    const safeUrl = redactUrlCredentials(url);
    if (this.visited.has(url)) {
      return null;
    }

    if (shouldSkipUrl(url, this.config?.excludePatterns || [])) {
      logger.debug(`Skipping URL: ${safeUrl}`);
      return null;
    }

    if (!isSameOrigin(url, this.rootOrigin)) {
      return null;
    }

    this.visited.add(url);

    const page = await this.context!.newPage();
    const startTime = Date.now();

    try {
      const response = await page.goto(url, {
        waitUntil: 'domcontentloaded',
        timeout: 30000,
      });
      // Give page a moment to finish loading dynamic content
      await page.waitForTimeout(1000);

      // Check for redirect duplicates: if the page redirected to an already-visited URL, skip it
      const finalUrl = normalizeUrl(page.url());
      if (finalUrl !== url) {
        if (!isSameSite(finalUrl, url)) {
          this.recordSkip(url, sourceUrl, `offsite:${new URL(finalUrl).hostname}`, {
            httpStatus: response?.status() || 0,
            loadTimeMs: Date.now() - startTime,
          });
          return null;
        }
        // example.com that redirects to www.example.com links to www pages
        if (depth === 0) this.rootOrigin = new URL(finalUrl).origin;
        if (this.visited.has(finalUrl)) {
          logger.debug(`Skipping redirect duplicate: ${safeUrl} → ${redactUrlCredentials(finalUrl)}`);
          await page.close();
          return null;
        }
        // Mark the final URL as visited to prevent future duplicates
        this.visited.add(finalUrl);
      }

      const httpStatus = response?.status() || 0;
      const loadTimeMs = Date.now() - startTime;
      const headers = response?.headers() || {};
      const contentType = headers['content-type'] || '';

      // Auditable-page filter: only 2xx HTML responses without an error
      // signature are scanned. Everything else is recorded as skipped with a
      // reason so the report can show what was excluded and why.
      let skipReason = resolveSkipReason({ httpStatus, headers, contentType });

      if (!skipReason) {
        // Soft error pages: 200 responses that are really error bodies
        const title = await page.title();
        const bodyText = await page.evaluate(() => document.body?.innerText || '').catch(() => '');
        if (isErrorPageSignature(title, bodyText)) {
          skipReason = 'error-signature';
        }
      }

      if (skipReason) {
        this.recordSkip(url, sourceUrl, skipReason, { httpStatus, loadTimeMs });
        await page.close();
        return null;
      }

      // Wait for custom selector if specified
      if (this.config?.waitForSelector) {
        await page.waitForSelector(this.config.waitForSelector, { timeout: 5000 }).catch(() => {});
      }

      const title = await page.title();

      // Extract all links
      const links = await page.evaluate(() => {
        const anchors = document.querySelectorAll('a[href]');
        return Array.from(anchors).map(a => (a as HTMLAnchorElement).href).filter(Boolean);
      });

      // Save page to database
      const pageRecord = PageModel.create(this.scanId, url, sourceUrl);
      PageModel.updateStatus(pageRecord.id, 'pending', { title, http_status: httpStatus, load_time_ms: loadTimeMs });

      // Emit event
      this.io?.to(this.scanId).emit('crawl:page:found', {
        scanId: this.scanId,
        url: safeUrl,
        title,
        depth,
        totalFound: this.visited.size,
      });

      logger.info(`Crawled: ${safeUrl}`, { httpStatus, loadTimeMs, linksFound: links.length });

      return { url, title, httpStatus, loadTimeMs, links };
    } catch (error) {
      logger.error(`Failed to crawl: ${safeUrl}`, {
        error: redactCredentialText((error as Error).message),
      });

      // Still record the page as discovered but with error
      const pageRecord = PageModel.create(this.scanId, url);
      PageModel.updateStatus(pageRecord.id, 'error');

      return null;
    } finally {
      await page.close();
    }
  }

  /** Keep a page that is not tested in the report, with the reason. */
  private recordSkip(
    url: string,
    sourceUrl: string | undefined,
    reason: SkipReason,
    response?: { httpStatus: number; loadTimeMs: number },
  ): void {
    const safeUrl = redactUrlCredentials(url);
    logger.info(`Skipping non-auditable page: ${safeUrl}`, { reason, ...response });
    const record = PageModel.create(this.scanId, url, sourceUrl);
    PageModel.updateStatus(record.id, 'skipped', {
      http_status: response?.httpStatus,
      skip_reason: reason,
      load_time_ms: response?.loadTimeMs,
    });
    this.io?.to(this.scanId).emit('crawl:page:skipped', {
      scanId: this.scanId,
      url: safeUrl,
      reason,
      httpStatus: response?.httpStatus,
    });
  }

  /** The site's robots.txt, fetched through the same guarded context as its pages. */
  private async loadRobots(config: ScanConfig): Promise<RobotsRules> {
    // A local or private address is the user's own site, and dev servers often disallow everything.
    if (!config.respectRobotsTxt || isLocalhostUrl(this.rootOrigin)) return ALLOW_ALL;
    const page = await this.context!.newPage();
    try {
      const response = await page.goto(`${this.rootOrigin}/robots.txt`, { waitUntil: 'commit', timeout: 10000 });
      const isText = (response?.headers()['content-type'] ?? 'text/plain').includes('text/plain');
      if (!response?.ok() || !isText) return ALLOW_ALL;
      return parseRobots(await response.text(), 'A11yCrawler');
    } catch (error) {
      logger.warn('Could not read robots.txt', { error: redactCredentialText((error as Error).message) });
      return ALLOW_ALL;
    } finally {
      await page.close();
    }
  }

  private processLinks(links: string[], currentUrl: string, currentDepth: number): void {
    if (!this.config || currentDepth >= this.config.maxDepth) {
      return;
    }

    for (const link of links) {
      const resolved = resolveUrl(currentUrl, link);
      if (!resolved) continue;

      const normalized = normalizeUrl(resolved);

      if (
        !this.visited.has(normalized) &&
        !this.queue.some(q => q.url === normalized) &&
        isSameOrigin(normalized, this.rootOrigin) &&
        !shouldSkipUrl(normalized, this.config.excludePatterns)
      ) {
        if (!this.robots.isAllowed(normalized)) {
          this.visited.add(normalized);
          if (++this.robotsSkips <= MAX_ROBOTS_SKIPS_LISTED) this.recordSkip(normalized, currentUrl, 'robots');
          continue;
        }

        // Limit dynamic URL patterns (e.g., news.action?id=XXX) to avoid
        // wasting crawl budget on identical page templates
        const pattern = getUrlPattern(normalized);
        if (pattern) {
          const count = this.patternCounts.get(pattern) || 0;
          if (count >= this.MAX_URLS_PER_PATTERN) {
            logger.debug(
              `Skipping URL (pattern limit reached): ${redactUrlCredentials(normalized)} [pattern: ${pattern}]`,
            );
            continue;
          }
          this.patternCounts.set(pattern, count + 1);
        }

        this.queue.push({ url: normalized, depth: currentDepth + 1, sourceUrl: currentUrl });
      }
    }
  }

  getAuthCookies(): Cookie[] {
    return [...this.authCookies];
  }

  private async performLogin(auth: { loginUrl: string; username: string; password: string }): Promise<void> {
    if (!this.context) return;

    const page = await this.context.newPage();
    try {
      logger.info('Performing form-based login', { loginUrl: redactUrlCredentials(auth.loginUrl) });

      await page.goto(auth.loginUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(1000);

      // Common username/email field selectors (tried in order)
      const usernameSelectors = [
        'input[type="email"]',
        'input[name="email"]',
        'input[name="username"]',
        'input[name="user"]',
        'input[name="login"]',
        'input[id="email"]',
        'input[id="username"]',
        'input[id="login"]',
        'input[autocomplete="username"]',
        'input[autocomplete="email"]',
        'input[type="text"]:first-of-type',
      ];

      // Common password field selectors
      const passwordSelectors = [
        'input[type="password"]',
        'input[name="password"]',
        'input[name="pass"]',
        'input[id="password"]',
        'input[autocomplete="current-password"]',
      ];

      // Helper: find a visible element from a list of selectors
      const findVisible = async (selectors: string[]) => {
        for (const selector of selectors) {
          const el = await page.$(selector);
          if (el && await el.isVisible()) return el;
        }
        return null;
      };

      // First attempt: look for visible login fields directly
      let usernameField = await findVisible(usernameSelectors);
      let passwordField = await findVisible(passwordSelectors);

      // If fields are hidden, try clicking a login toggle/dropdown button first
      if (!usernameField || !passwordField) {
        logger.info('Login fields not visible, looking for login toggle button');

        // Login text variants to search for (case-insensitive via Playwright :has-text)
        const loginTexts = ['Login', 'Log in', 'Sign in', 'Log In', 'Sign In'];
        const toggleSelectors: string[] = [];

        for (const text of loginTexts) {
          // Bootstrap 3/4/5 dropdown toggles (class is shared across all versions)
          toggleSelectors.push(`.dropdown-toggle:has-text("${text}")`);
          // Bootstrap 5 data attribute
          toggleSelectors.push(`[data-bs-toggle="dropdown"]:has-text("${text}")`);
          // Bootstrap 3/4 data attribute
          toggleSelectors.push(`[data-toggle="dropdown"]:has-text("${text}")`);
          // Generic buttons and links
          toggleSelectors.push(`button:has-text("${text}")`);
          toggleSelectors.push(`a:has-text("${text}")`);
          // Scoped to nav/header areas
          toggleSelectors.push(`nav :has-text("${text}")`);
          toggleSelectors.push(`header :has-text("${text}")`);
        }
        // Class/ID based fallbacks
        toggleSelectors.push('.login-toggle', '#login-toggle', '.login-btn', '#login-btn');

        for (const selector of toggleSelectors) {
          const toggle = await page.$(selector);
          if (toggle && await toggle.isVisible()) {
            logger.info('Found login toggle button, clicking', { selector });
            await toggle.click();
            // Wait for dropdown animation and DOM update
            await page.waitForTimeout(1000);
            // Also wait for a password field to appear (confirms dropdown opened)
            await page.waitForSelector('input[type="password"]', { timeout: 3000 }).catch(() => {});
            break;
          }
        }

        // Retry finding fields after opening dropdown
        if (!usernameField) usernameField = await findVisible(usernameSelectors);
        if (!passwordField) passwordField = await findVisible(passwordSelectors);
      }

      if (!usernameField) {
        logger.warn('Could not find username/email input field on login page');
        await page.close();
        return;
      }

      if (!passwordField) {
        logger.warn('Could not find password input field on login page');
        await page.close();
        return;
      }

      // Fill credentials
      await usernameField.fill(auth.username);
      await passwordField.fill(auth.password);

      // Submit the form — try clicking a submit button, fallback to Enter key
      const submitSelectors = [
        'button[type="submit"]',
        'input[type="submit"]',
        'button:has-text("Log in")',
        'button:has-text("Login")',
        'button:has-text("Sign in")',
        'button:has-text("Submit")',
      ];

      let submitted = false;
      for (const selector of submitSelectors) {
        const btn = await page.$(selector);
        if (btn && await btn.isVisible()) {
          await Promise.all([
            page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => {}),
            btn.click(),
          ]);
          submitted = true;
          break;
        }
      }

      if (!submitted) {
        // Fallback: press Enter on password field
        await Promise.all([
          page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => {}),
          passwordField.press('Enter'),
        ]);
      }

      // Wait for post-login page to settle
      await page.waitForTimeout(2000);

      const finalUrl = page.url();
      const safeFinalUrl = redactUrlCredentials(finalUrl);
      const finalTitle = await page.title();
      const cookies = await this.context!.cookies();
      const sessionCookies = cookies.filter(c =>
        /session|token|auth|jwt|sid|connect\.sid/i.test(c.name)
      );

      // Detect if login form is still visible (strong failure signal)
      const loginFormStillVisible = await page.$('input[type="password"]:visible').then(el => !!el).catch(() => false);

      if (loginFormStillVisible || finalUrl === auth.loginUrl) {
        logger.warn('Login likely FAILED', {
          reason: loginFormStillVisible ? 'password field still visible' : 'still on login URL',
          finalUrl: safeFinalUrl,
          finalTitle,
          sessionCookies: sessionCookies.length,
        });
        this.io?.to(this.scanId).emit('scan:auth', {
          scanId: this.scanId,
          success: false,
          message: 'Login may have failed — credentials might be incorrect or form structure not recognized',
        });
      } else {
        logger.info('Login likely SUCCEEDED', {
          finalUrl: safeFinalUrl,
          finalTitle,
          sessionCookies: sessionCookies.map(c => c.name),
          totalCookies: cookies.length,
        });
        this.io?.to(this.scanId).emit('scan:auth', {
          scanId: this.scanId,
          success: true,
          message: 'Authenticated successfully',
        });
      }
    } catch (error) {
      logger.error('Login failed', {
        error: redactCredentialText((error as Error).message),
        loginUrl: redactUrlCredentials(auth.loginUrl),
      });
    } finally {
      await page.close();
    }
  }

  cancel(): void {
    this.isCancelled = true;
    logger.info('Crawl cancelled', { scanId: this.scanId });
  }

  async close(): Promise<void> {
    if (this.context) {
      await this.context.close();
    }
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
    this.context = null;
    this.authCookies = [];
    this.config = null;
    logger.info('Browser closed');
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export const crawlerService = new CrawlerService();
