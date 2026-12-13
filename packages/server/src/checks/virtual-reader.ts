import { readFileSync } from 'fs';
import { createRequire } from 'module';
import type { Page } from 'playwright';
import { logger } from '../utils/logger.js';

/**
 * Simulated screen reader pass (Guidepup Virtual Screen Reader, MIT).
 *
 * It walks the accessibility tree the way a screen reader's "next item"
 * command would and records what it would say. It is a simulation: it is
 * shown as a reading-order preview and never counted as evidence that a real
 * screen reader works.
 */

let cachedSource: string | null | undefined;

function loadSource(): string | null {
  if (cachedSource !== undefined) return cachedSource;
  try {
    const require = createRequire(import.meta.url);
    const pkgPath = require.resolve('@guidepup/virtual-screen-reader/package.json');
    const file = pkgPath.replace(/package\.json$/, 'lib/esm/index.browser.js');
    const esm = readFileSync(file, 'utf-8');
    // The bundle is one self-contained ES module ending in `export{a as Virtual,b as virtual}`
    // followed only by license comments. Turn it into a classic script that sets a global.
    const start = esm.lastIndexOf('export{');
    const end = start >= 0 ? esm.indexOf('}', start) : -1;
    if (start < 0 || end < 0) throw new Error('Unexpected virtual screen reader bundle format');
    const binding = esm.slice(start + 'export{'.length, end)
      .split(',')
      .map(part => part.trim().split(/\s+as\s+/))
      .find(([, alias]) => alias === 'virtual');
    if (!binding) throw new Error('virtual export not found in bundle');
    const body = `${esm.slice(0, start)};${esm.slice(end + 1).replace(/\/\/# sourceMappingURL=.*$/m, '')}`;
    cachedSource = `(() => {${body}\nwindow.__apVirtual = ${binding[0]};})();`;
  } catch (error) {
    logger.warn('Virtual screen reader unavailable', { error: (error as Error).message });
    cachedSource = null;
  }
  return cachedSource;
}

export async function readVirtually(page: Page, maxPhrases = 60, timeoutMs = 8000): Promise<string[] | null> {
  const source = loadSource();
  if (!source) return null;
  const run = async (): Promise<string[]> => {
    await page.evaluate(source);
    return page.evaluate(async (limit: number) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const virtual = (window as any).__apVirtual;
      await virtual.start({ container: document.body });
      try {
        for (let i = 0; i < limit; i++) {
          const last = await virtual.lastSpokenPhrase();
          if (last === 'end of document') break;
          await virtual.next();
        }
        return (await virtual.spokenPhraseLog()) as string[];
      } finally {
        await virtual.stop();
      }
    }, maxPhrases);
  };
  try {
    const result = await Promise.race([
      run(),
      new Promise<null>(resolve => setTimeout(() => resolve(null), timeoutMs)),
    ]);
    return result ? result.slice(0, maxPhrases + 1).map(phrase => phrase.slice(0, 200)) : null;
  } catch (error) {
    logger.warn('Virtual screen reader pass failed', { error: (error as Error).message });
    return null;
  }
}
