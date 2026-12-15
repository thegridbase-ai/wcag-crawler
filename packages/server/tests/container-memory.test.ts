import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { containerMemoryPressure, readContainerMemory, watchContainerMemory } from '../src/utils/container-memory.js';

const MB = 1024 * 1024;
const roots: string[] = [];

function cgroup(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'cgroup-'));
  roots.push(root);
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(join(root, name, '..'), { recursive: true });
    writeFileSync(join(root, name), content);
  }
  return root;
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('readContainerMemory', () => {
  it('reads cgroup v2 usage without reclaimable file cache', () => {
    const root = cgroup({
      'memory.current': String(400 * MB),
      'memory.stat': `anon ${300 * MB}\ninactive_file ${100 * MB}\nactive_file ${5 * MB}\n`,
      'memory.max': String(512 * MB),
    });
    expect(readContainerMemory(root, NaN)).toEqual({ usedMb: 300, limitMb: 512 });
  });

  it('reads cgroup v1', () => {
    const root = cgroup({
      'memory/memory.usage_in_bytes': String(250 * MB),
      'memory/memory.stat': `total_inactive_file ${50 * MB}\n`,
      'memory/memory.limit_in_bytes': String(1024 * MB),
    });
    expect(readContainerMemory(root, NaN)).toEqual({ usedMb: 200, limitMb: 1024 });
  });

  it('uses MEMORY_LIMIT_MB when the cgroup has no limit or a larger one', () => {
    const unlimited = cgroup({ 'memory.current': String(100 * MB), 'memory.max': 'max' });
    expect(readContainerMemory(unlimited, 512)).toEqual({ usedMb: 100, limitMb: 512 });
    expect(readContainerMemory(unlimited, NaN)).toBeNull();

    const larger = cgroup({ 'memory.current': String(100 * MB), 'memory.max': String(2048 * MB) });
    expect(readContainerMemory(larger, 512)?.limitMb).toBe(512);
  });

  it('returns null outside a Linux container', () => {
    expect(readContainerMemory(join(tmpdir(), 'no-such-cgroup'), 512)).toBeNull();
  });
});

describe('containerMemoryPressure', () => {
  it('is the share of the limit in use', () => {
    expect(containerMemoryPressure(() => ({ usedMb: 384, limitMb: 512 }))).toBe(0.75);
    expect(containerMemoryPressure(() => null)).toBeNull();
  });
});

describe('watchContainerMemory', () => {
  afterEach(() => vi.useRealTimers());

  it('calls back once when memory reaches the threshold', () => {
    vi.useFakeTimers();
    const readings = [0.5, 0.6, 0.79, 0.83, 0.9];
    const onLimit = vi.fn();
    watchContainerMemory(0.8, onLimit, 200, () => readings.shift() ?? 0.95);

    vi.advanceTimersByTime(400);
    expect(onLimit).not.toHaveBeenCalled();
    vi.advanceTimersByTime(200);
    expect(onLimit).toHaveBeenCalledWith(0.83);
    vi.advanceTimersByTime(2000);
    expect(onLimit).toHaveBeenCalledTimes(1);
  });

  it('reads a changing threshold on every check', () => {
    vi.useFakeTimers();
    let threshold = 0.9;
    const onLimit = vi.fn();
    watchContainerMemory(() => threshold, onLimit, 200, () => 0.85);

    vi.advanceTimersByTime(600);
    expect(onLimit).not.toHaveBeenCalled();
    threshold = 0.8;
    vi.advanceTimersByTime(200);
    expect(onLimit).toHaveBeenCalledWith(0.85);
  });

  it('stops when asked and does nothing without a limit', () => {
    vi.useFakeTimers();
    const onLimit = vi.fn();
    const stop = watchContainerMemory(0.8, onLimit, 200, () => 0.9);
    stop();
    vi.advanceTimersByTime(1000);
    expect(onLimit).not.toHaveBeenCalled();

    const read = vi.fn(() => null);
    watchContainerMemory(0.8, onLimit, 200, read);
    vi.advanceTimersByTime(1000);
    expect(read).toHaveBeenCalledTimes(1);
    expect(onLimit).not.toHaveBeenCalled();
  });
});
