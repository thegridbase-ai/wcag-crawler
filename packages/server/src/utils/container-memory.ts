import { readFileSync } from 'fs';

export interface ContainerMemory {
  usedMb: number;
  limitMb: number;
}

const MB = 1024 * 1024;
const UNLIMITED = 2 ** 50;

function readBytes(path: string): number | null {
  try {
    const value = Number(readFileSync(path, 'utf8').trim());
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

function readStat(path: string, key: string): number {
  try {
    const line = readFileSync(path, 'utf8').split('\n').find(entry => entry.startsWith(`${key} `));
    return line ? Number(line.slice(key.length + 1)) || 0 : 0;
  } catch {
    return 0;
  }
}

/**
 * Memory of the whole container (server plus browser processes) as a host
 * counts it toward the limit: cgroup usage minus file cache the kernel can
 * reclaim. The limit is the smaller of the cgroup limit and MEMORY_LIMIT_MB.
 * Returns null outside a memory-limited Linux container.
 */
export function readContainerMemory(
  root = '/sys/fs/cgroup',
  configuredLimitMb = Number(process.env.MEMORY_LIMIT_MB),
): ContainerMemory | null {
  let used = readBytes(`${root}/memory.current`);
  let limit: number | null;
  if (used !== null) {
    used -= readStat(`${root}/memory.stat`, 'inactive_file');
    limit = readBytes(`${root}/memory.max`);
  } else {
    used = readBytes(`${root}/memory/memory.usage_in_bytes`);
    if (used === null) return null;
    used -= readStat(`${root}/memory/memory.stat`, 'total_inactive_file');
    limit = readBytes(`${root}/memory/memory.limit_in_bytes`);
  }

  const limits = [
    limit !== null && limit < UNLIMITED ? limit / MB : Infinity,
    configuredLimitMb > 0 ? configuredLimitMb : Infinity,
  ];
  const limitMb = Math.min(...limits);
  if (!Number.isFinite(limitMb)) return null;

  return { usedMb: Math.round(Math.max(0, used) / MB), limitMb: Math.round(limitMb) };
}

/** Share of the container limit in use, from 0 to 1, or null when unknown. */
export function containerMemoryPressure(read: () => ContainerMemory | null = readContainerMemory): number | null {
  const memory = read();
  return memory ? memory.usedMb / memory.limitMb : null;
}

/**
 * Calls onLimit once, as soon as the container's memory reaches the given
 * share of its limit (read on every check, so it can change). Returns a
 * function that stops watching. Does nothing outside a memory-limited
 * container.
 */
export function watchContainerMemory(
  threshold: number | (() => number),
  onLimit: (pressure: number) => void,
  intervalMs = 200,
  read: () => number | null = containerMemoryPressure,
): () => void {
  if (read() === null) return () => {};
  const timer = setInterval(() => {
    const pressure = read();
    const limit = typeof threshold === 'function' ? threshold() : threshold;
    if (pressure !== null && pressure >= limit) {
      clearInterval(timer);
      onLimit(pressure);
    }
  }, intervalMs);
  timer.unref();
  return () => clearInterval(timer);
}
