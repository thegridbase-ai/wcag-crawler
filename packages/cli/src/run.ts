import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, relative } from 'node:path';
import { initializeDatabase } from '../../server/src/db/database.js';
import { ScanModel, type ScanConfig } from '../../server/src/models/scan.model.js';
import { cancelActiveScan, executeScan } from '../../server/src/services/scan-pipeline.js';
import { reportService, type FullReport } from '../../server/src/services/report.service.js';
import { generateExportHtml } from '../../server/src/services/html-report.js';
import {
  generateFixReportMarkdown,
  renderPdf,
} from '../../server/src/services/report-export.js';
import { generateVpatHtml } from '../../server/src/services/vpat-export.js';
import { setLogWriter } from '../../server/src/utils/logger.js';
import { CliUsageError, USAGE, parseCliArgs, type CliOptions, type ReportFormat } from './options.js';
import { ensureChromium } from './chromium.js';
import { publishToGitHub, type GitHubEnv } from './github.js';
import { evaluateOutcome } from './outcome.js';
import { createProgressSink } from './progress.js';
import { formatSummary } from './summary.js';

export interface CliIo {
  stdout(text: string): void;
  stderr(text: string): void;
}

export const EXIT = { passed: 0, failed: 1, error: 2, cancelled: 130 } as const;

const processIo: CliIo = {
  stdout: text => process.stdout.write(`${text}\n`),
  stderr: text => process.stderr.write(`${text}\n`),
};

export async function runCli(argv: string[], io: CliIo = processIo, env: GitHubEnv = process.env): Promise<number> {
  let options: CliOptions;
  try {
    const command = parseCliArgs(argv);
    if (command.kind === 'help') {
      io.stdout(USAGE);
      return EXIT.passed;
    }
    if (command.kind === 'version') {
      io.stdout(readVersion());
      return EXIT.passed;
    }
    options = command.options;
  } catch (error) {
    if (!(error instanceof CliUsageError)) throw error;
    io.stderr(`accesspulse: ${error.message}\n\n${USAGE}`);
    return EXIT.error;
  }

  setLogWriter(options.verbose ? (_level, line) => io.stderr(line) : () => {});
  try {
    return await scanAndReport(options, io, env);
  } finally {
    setLogWriter(null);
  }
}

async function scanAndReport(options: CliOptions, io: CliIo, env: GitHubEnv): Promise<number> {
  try {
    await ensureChromium(io.stderr);
  } catch (error) {
    io.stderr(`accesspulse: ${(error as Error).message}`);
    return EXIT.error;
  }

  // Each run keeps its scan data in memory; nothing is written outside --out.
  process.env.DATABASE_PATH = ':memory:';
  initializeDatabase();

  const config = toScanConfig(options);
  const scan = ScanModel.create(options.url, config);
  const progress = (line: string) => {
    if (!options.quiet) io.stderr(line);
  };

  let cancelled = false;
  const onInterrupt = () => {
    if (cancelled) process.exit(EXIT.cancelled);
    cancelled = true;
    progress('Cancelling (press Ctrl+C again to quit now)');
    ScanModel.updateStatus(scan.id, 'failed', 'Cancelled');
    cancelActiveScan();
  };
  process.on('SIGINT', onInterrupt);

  try {
    await executeScan(scan.id, options.url, config, createProgressSink(options.url, progress));
  } catch (error) {
    io.stderr(`accesspulse: scan failed: ${(error as Error).message}`);
    return EXIT.error;
  } finally {
    process.off('SIGINT', onInterrupt);
  }
  if (cancelled) return EXIT.cancelled;

  const report = reportService.generateReport(scan.id);
  if (!report) {
    io.stderr('accesspulse: the scan finished but no report could be built.');
    return EXIT.error;
  }

  let files: string[];
  try {
    files = await writeReports(report, options);
  } catch (error) {
    io.stderr(`accesspulse: could not write reports to ${options.outDir}: ${(error as Error).message}`);
    return EXIT.error;
  }

  const outcome = evaluateOutcome(report, options);
  if (!options.quiet) io.stderr('');
  io.stdout(formatSummary(report, files, outcome));
  try {
    for (const line of await publishToGitHub(report, outcome, options.outDir, env)) io.stdout(line);
  } catch (error) {
    io.stderr(`accesspulse: could not write GitHub Actions outputs: ${(error as Error).message}`);
  }
  return outcome.passed ? EXIT.passed : EXIT.failed;
}

function toScanConfig(options: CliOptions): ScanConfig {
  return {
    maxPages: options.maxPages,
    maxDepth: options.maxDepth,
    concurrency: options.concurrency,
    delay: 500,
    excludePatterns: options.exclude,
    waitForSelector: null,
    respectRobotsTxt: options.respectRobotsTxt,
    viewport: { width: 1280, height: 720 },
    authentication: null,
    wcagVersion: options.wcagVersion,
    wcagLevel: options.wcagLevel,
    deepChecks: options.deepChecks,
    // The person running the CLI owns this machine, so the server's guard
    // against reaching private networks does not apply: localhost and
    // staging hosts are exactly what a local or CI run needs to test.
    entitlementTier: 'admin',
  };
}

const FILE_NAMES: Record<ReportFormat, string> = {
  html: 'report.html',
  json: 'report.json',
  md: 'fix-report.md',
  vpat: 'acr-draft.html',
  pdf: 'report.pdf',
};

async function writeReports(report: FullReport, options: CliOptions): Promise<string[]> {
  await mkdir(options.outDir, { recursive: true });
  const written: string[] = [];
  for (const format of options.formats) {
    const path = join(options.outDir, FILE_NAMES[format]);
    await writeFile(path, await renderFormat(report, format));
    const shown = relative(process.cwd(), path);
    // A path that climbs out of the current folder is easier to use in full.
    written.push(shown.startsWith('..') ? path : shown);
  }
  return written;
}

async function renderFormat(report: FullReport, format: ReportFormat): Promise<string | Buffer> {
  switch (format) {
    case 'html':
      return generateExportHtml(report);
    case 'json':
      return `${JSON.stringify(report, null, 2)}\n`;
    case 'md':
      return generateFixReportMarkdown(report);
    case 'vpat':
      return generateVpatHtml(report);
    case 'pdf':
      return renderPdf(generateExportHtml(report));
  }
}

function readVersion(): string {
  // Resolves to packages/cli/package.json from both src/ (tests) and dist/ (bundle).
  const pkg = createRequire(import.meta.url)('../package.json') as { version: string };
  return pkg.version;
}
