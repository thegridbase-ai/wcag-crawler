import { describe, expect, it } from 'vitest';
import { rootSkipMessage } from '../src/services/scan-pipeline.js';

describe('rootSkipMessage', () => {
  it('explains a 403 as the site refusing automated browsers', () => {
    const message = rootSkipMessage('http-403');
    expect(message).toContain('No auditable pages found');
    expect(message).toContain('the site refused the scanner (HTTP 403)');
    expect(message).toContain('A11yCrawler');
  });

  it('says to try again later for rate limits and server errors', () => {
    expect(rootSkipMessage('http-429')).toContain('rate-limiting the scanner (HTTP 429). Try again later.');
    expect(rootSkipMessage('http-503')).toContain('server error (HTTP 503). Try again later.');
  });

  it('names the site a start address redirects to', () => {
    expect(rootSkipMessage('offsite:www.leefl.gov')).toBe(
      'No auditable pages found: this address redirects to another site (www.leefl.gov). Start the scan from that address instead.',
    );
  });

  it('keeps the existing wording for other reasons', () => {
    expect(rootSkipMessage('http-404')).toBe('No auditable pages found: root URL was skipped — HTTP 404 response.');
    expect(rootSkipMessage('auth-gated')).toContain('configure authentication under Advanced Options');
    expect(rootSkipMessage(null)).toBe('No auditable pages found: the root URL could not be crawled.');
  });
});
