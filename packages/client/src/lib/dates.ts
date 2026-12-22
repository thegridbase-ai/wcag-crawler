/** The database stores UTC as "2026-12-22 19:01:00", which browsers read as local time. */
export function parseServerDate(value: string): Date {
  return new Date(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(value) && !/(Z|[+-]\d{2}:?\d{2})$/.test(value) ? `${value.replace(' ', 'T')}Z` : value);
}

export function formatServerDate(value: string, timeZone?: string): string {
  return parseServerDate(value).toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone,
  });
}
