import { describe, expect, it } from 'vitest';
import { CliUsageError, parseCliArgs, type CliOptions } from '../src/options.js';

function run(argv: string[]): CliOptions {
  const command = parseCliArgs(argv);
  if (command.kind !== 'run') throw new Error(`expected a run command, got ${command.kind}`);
  return command.options;
}

describe('parseCliArgs', () => {
  it('applies the documented defaults', () => {
    expect(run(['https://example.com'])).toEqual({
      url: 'https://example.com/',
      wcagVersion: '2.1',
      wcagLevel: 'AA',
      maxPages: 50,
      maxDepth: 3,
      concurrency: 3,
      deepChecks: true,
      exclude: [],
      respectRobotsTxt: true,
      outDir: 'accesspulse-report',
      formats: ['html', 'json'],
      threshold: 0,
      failOnCritical: false,
      failOnCriteria: false,
      quiet: false,
      verbose: false,
    });
  });

  it('accepts bare hosts and localhost with a port', () => {
    expect(run(['example.com']).url).toBe('http://example.com/');
    expect(run(['localhost:3000/docs']).url).toBe('http://localhost:3000/docs');
  });

  it('reads every option', () => {
    const options = run([
      'http://127.0.0.1:8080', '--wcag', '2.2', '--level', 'aaa', '--max-pages', '200',
      '--max-depth', '5', '--concurrency', '1', '--exclude', '/blog/*', '--exclude', '*.pdf',
      '--ignore-robots', '--no-deep-checks', '--out', 'a11y', '--format', 'md, json,md',
      '--threshold', '90', '--fail-on-critical', '--fail-on-criteria', '--quiet', '--verbose',
    ]);
    expect(options).toMatchObject({
      wcagVersion: '2.2',
      wcagLevel: 'AAA',
      maxPages: 200,
      maxDepth: 5,
      concurrency: 1,
      exclude: ['/blog/*', '*.pdf'],
      respectRobotsTxt: false,
      deepChecks: false,
      outDir: 'a11y',
      formats: ['md', 'json'],
      threshold: 90,
      failOnCritical: true,
      failOnCriteria: true,
      quiet: true,
      verbose: true,
    });
  });

  it('recognises help and version', () => {
    expect(parseCliArgs(['--help'])).toEqual({ kind: 'help' });
    expect(parseCliArgs(['-v'])).toEqual({ kind: 'version' });
  });

  it.each([
    [[], 'Missing the URL'],
    [['a.com', 'b.com'], 'Expected one URL'],
    [['ftp://example.com'], 'http or https'],
    [['https://user:pw@example.com'], 'username or password'],
    [['example.com', '--wcag', '3.0'], '--wcag'],
    [['example.com', '--level', 'B'], '--level'],
    [['example.com', '--max-pages', '0'], '--max-pages'],
    [['example.com', '--max-pages', '2.5'], '--max-pages'],
    [['example.com', '--threshold', '101'], '--threshold'],
    [['example.com', '--format', 'docx'], 'Unknown format'],
    [['example.com', '--format', ','], 'at least one format'],
    [['example.com', '--unknown'], 'Unknown option'],
  ])('rejects %j', (argv, message) => {
    expect(() => parseCliArgs(argv)).toThrow(CliUsageError);
    expect(() => parseCliArgs(argv)).toThrow(message);
  });
});
