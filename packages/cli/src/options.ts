import { parseArgs } from 'node:util';
import type { WcagLevel, WcagVersion } from '../../server/src/models/scan.model.js';

export const REPORT_FORMATS = ['html', 'json', 'md', 'vpat', 'pdf'] as const;
export type ReportFormat = (typeof REPORT_FORMATS)[number];

export interface CliOptions {
  url: string;
  wcagVersion: WcagVersion;
  wcagLevel: WcagLevel;
  maxPages: number;
  maxDepth: number;
  concurrency: number;
  deepChecks: boolean;
  exclude: string[];
  respectRobotsTxt: boolean;
  outDir: string;
  formats: ReportFormat[];
  threshold: number;
  failOnCritical: boolean;
  failOnCriteria: boolean;
  quiet: boolean;
  verbose: boolean;
}

export type ParsedCommand =
  | { kind: 'help' }
  | { kind: 'version' }
  | { kind: 'run'; options: CliOptions };

/** A mistake in the command line; the message is shown to the user with the usage text. */
export class CliUsageError extends Error {}

export const USAGE = `Usage: accesspulse <url> [options]

Crawl a site and test every page against WCAG with axe-core plus keyboard,
focus, reflow and text-spacing checks. Runs on this machine, so localhost
and staging URLs work.

Standard
  --wcag <version>        2.0, 2.1 or 2.2 (default 2.1)
  --level <level>         A, AA or AAA (default AA)

Crawl
  --max-pages <n>         Pages to test, 1-500 (default 50)
  --max-depth <n>         Link depth from the start URL, 1-10 (default 3)
  --concurrency <n>       Pages tested in parallel, 1-5 (default 3)
  --exclude <pattern>     Skip URLs matching the pattern (* is a wildcard); repeatable
  --ignore-robots         Crawl paths that robots.txt disallows
  --no-deep-checks        Run axe-core only, without keyboard, focus and reflow tests

Reports
  --out <dir>             Output directory (default ./accesspulse-report)
  --format <list>         Comma-separated: html, json, md, vpat, pdf (default html,json)

Exit code
  --threshold <score>     Exit 1 if the score is below this, 0-100 (default 0)
  --fail-on-critical      Exit 1 if any critical issue is found
  --fail-on-criteria      Exit 1 if any success criterion fails automated checks

Other
  --quiet                 Print only the final summary
  --verbose               Also print internal logs to stderr
  -h, --help              Show this help
  -v, --version           Show the version

Exit codes: 0 passed, 1 a failure condition above was met, 2 the scan could not
run, 130 cancelled.

Automated checks can show that something fails; they cannot prove that a site
conforms. Criteria marked manual or needs review must be tested by a person.`;

const WCAG_VERSIONS: readonly WcagVersion[] = ['2.0', '2.1', '2.2'];
const WCAG_LEVELS: readonly WcagLevel[] = ['A', 'AA', 'AAA'];

export function parseCliArgs(argv: string[]): ParsedCommand {
  let parsed: ReturnType<typeof parseWithNode>;
  try {
    parsed = parseWithNode(argv);
  } catch (error) {
    throw new CliUsageError((error as Error).message);
  }
  const { values, positionals } = parsed;

  if (values.help) return { kind: 'help' };
  if (values.version) return { kind: 'version' };

  if (positionals.length === 0) throw new CliUsageError('Missing the URL to scan.');
  if (positionals.length > 1) throw new CliUsageError(`Expected one URL, got ${positionals.length}.`);

  const wcagVersion = values.wcag as WcagVersion;
  if (!WCAG_VERSIONS.includes(wcagVersion)) {
    throw new CliUsageError(`--wcag must be one of ${WCAG_VERSIONS.join(', ')}.`);
  }
  const wcagLevel = values.level.toUpperCase() as WcagLevel;
  if (!WCAG_LEVELS.includes(wcagLevel)) {
    throw new CliUsageError(`--level must be one of ${WCAG_LEVELS.join(', ')}.`);
  }

  return {
    kind: 'run',
    options: {
      url: parseTargetUrl(positionals[0]),
      wcagVersion,
      wcagLevel,
      maxPages: parseInteger('--max-pages', values['max-pages'], 1, 500),
      maxDepth: parseInteger('--max-depth', values['max-depth'], 1, 10),
      concurrency: parseInteger('--concurrency', values.concurrency, 1, 5),
      deepChecks: !values['no-deep-checks'],
      exclude: values.exclude,
      respectRobotsTxt: !values['ignore-robots'],
      outDir: values.out,
      formats: parseFormats(values.format),
      threshold: parseInteger('--threshold', values.threshold, 0, 100),
      failOnCritical: values['fail-on-critical'],
      failOnCriteria: values['fail-on-criteria'],
      quiet: values.quiet,
      verbose: values.verbose,
    },
  };
}

function parseWithNode(argv: string[]) {
  return parseArgs({
    args: argv,
    allowPositionals: true,
    strict: true,
    options: {
      wcag: { type: 'string', default: '2.1' },
      level: { type: 'string', default: 'AA' },
      'max-pages': { type: 'string', default: '50' },
      'max-depth': { type: 'string', default: '3' },
      concurrency: { type: 'string', default: '3' },
      exclude: { type: 'string', multiple: true, default: [] },
      'ignore-robots': { type: 'boolean', default: false },
      'no-deep-checks': { type: 'boolean', default: false },
      out: { type: 'string', default: 'accesspulse-report' },
      format: { type: 'string', default: 'html,json' },
      threshold: { type: 'string', default: '0' },
      'fail-on-critical': { type: 'boolean', default: false },
      'fail-on-criteria': { type: 'boolean', default: false },
      quiet: { type: 'boolean', default: false },
      verbose: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
      version: { type: 'boolean', short: 'v', default: false },
    },
  });
}

function parseTargetUrl(input: string): string {
  // Accept "example.com" and "localhost:3000" the way people type them.
  const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(input) ? input : `http://${input}`;
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    throw new CliUsageError(`Not a valid URL: ${input}`);
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new CliUsageError('The URL must use http or https.');
  }
  if (url.username || url.password) {
    throw new CliUsageError('The URL must not contain a username or password.');
  }
  return url.toString();
}

function parseInteger(flag: string, raw: string, min: number, max: number): number {
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new CliUsageError(`${flag} must be a whole number from ${min} to ${max}.`);
  }
  return value;
}

function parseFormats(raw: string): ReportFormat[] {
  const formats = raw.split(',').map(f => f.trim().toLowerCase()).filter(Boolean);
  if (formats.length === 0) throw new CliUsageError('--format needs at least one format.');
  for (const format of formats) {
    if (!(REPORT_FORMATS as readonly string[]).includes(format)) {
      throw new CliUsageError(`Unknown format "${format}". Use ${REPORT_FORMATS.join(', ')}.`);
    }
  }
  return [...new Set(formats)] as ReportFormat[];
}
