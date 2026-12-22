import { describe, expect, it } from 'vitest';
import { formatServerDate, parseServerDate } from './dates';

describe('server dates', () => {
  it('reads database times as UTC', () => {
    expect(parseServerDate('2026-12-22 19:01:00').toISOString()).toBe('2026-12-22T19:01:00.000Z');
    expect(parseServerDate('2026-12-22T19:01:00.000Z').toISOString()).toBe('2026-12-22T19:01:00.000Z');
  });

  it('shows them in the time zone of the reader', () => {
    expect(formatServerDate('2026-12-22 19:01:00', 'America/New_York')).toMatch(/^Dec 22, 2026, 2:01\sPM$/);
  });
});
