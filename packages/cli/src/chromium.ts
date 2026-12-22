import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { chromium } from 'playwright';

/** The browser is missing and could not be installed, or it cannot start on this system. */
export class ChromiumError extends Error {}

export interface ChromiumTools {
  /** Start and close Chromium; rejects when it is missing or broken. */
  tryLaunch(): Promise<void>;
  /** Download Chromium; resolves to the installer's exit code. */
  install(): Promise<number>;
}

const tools: ChromiumTools = {
  async tryLaunch() {
    const browser = await chromium.launch();
    await browser.close();
  },
  install() {
    // Playwright's own installer, so the browser always matches the installed version.
    const playwright = dirname(createRequire(import.meta.url).resolve('playwright/package.json'));
    return new Promise((resolve, reject) => {
      // Its output goes to stderr: stdout carries only the summary.
      const child = spawn(process.execPath, [join(playwright, 'cli.js'), 'install', '--only-shell', 'chromium'], {
        stdio: ['ignore', 2, 2],
      });
      child.on('error', reject);
      child.on('close', code => resolve(code ?? 1));
    });
  },
};

/** Make sure the test browser can start, downloading it on the first run. */
export async function ensureChromium(writeLine: (line: string) => void, { tryLaunch, install }: ChromiumTools = tools): Promise<void> {
  try {
    await tryLaunch();
    return;
  } catch (error) {
    if (!isMissing(error as Error)) throw explain(error as Error);
  }

  writeLine('First run: downloading the test browser (Chromium, about 100 MB). This happens once.');
  const code = await install().catch(() => 1);
  if (code !== 0) {
    throw new ChromiumError('The test browser could not be downloaded. Check your connection, or run: npx playwright install chromium');
  }
  try {
    await tryLaunch();
  } catch (error) {
    throw explain(error as Error);
  }
}

function isMissing(error: Error): boolean {
  return /Executable doesn't exist|playwright install(?!-deps)/i.test(error.message);
}

function explain(error: Error): Error {
  if (/missing dependencies|error while loading shared libraries|install-deps/i.test(error.message)) {
    return new ChromiumError('The test browser needs system libraries that are not installed. Run: npx playwright install-deps chromium');
  }
  return new ChromiumError(`The test browser could not start: ${error.message.split('\n')[0]}`);
}
