import { describe, expect, it, vi } from 'vitest';
import { ensureChromium } from '../src/chromium.js';

const missing = new Error("browserType.launch: Executable doesn't exist at /cache/chrome\nPlease run: npx playwright install");
const noLibraries = new Error('Host system is missing dependencies to run browsers. Please run: npx playwright install-deps');

describe('ensureChromium', () => {
  it('does nothing when the browser starts', async () => {
    const install = vi.fn();
    const lines: string[] = [];
    await ensureChromium(line => lines.push(line), { tryLaunch: async () => {}, install });
    expect(install).not.toHaveBeenCalled();
    expect(lines).toEqual([]);
  });

  it('downloads a missing browser once and says so', async () => {
    const tryLaunch = vi.fn().mockRejectedValueOnce(missing).mockResolvedValue(undefined);
    const install = vi.fn().mockResolvedValue(0);
    const lines: string[] = [];
    await ensureChromium(line => lines.push(line), { tryLaunch, install });
    expect(install).toHaveBeenCalledTimes(1);
    expect(tryLaunch).toHaveBeenCalledTimes(2);
    expect(lines.join('\n')).toContain('First run');
  });

  it('tells how to install the browser by hand when the download fails', async () => {
    const attempt = ensureChromium(() => {}, { tryLaunch: async () => { throw missing; }, install: async () => 1 });
    await expect(attempt).rejects.toThrow('npx playwright install chromium');
  });

  it('names the missing system libraries instead of downloading again', async () => {
    const install = vi.fn();
    const attempt = ensureChromium(() => {}, { tryLaunch: async () => { throw noLibraries; }, install });
    await expect(attempt).rejects.toThrow('npx playwright install-deps chromium');
    expect(install).not.toHaveBeenCalled();
  });
});
