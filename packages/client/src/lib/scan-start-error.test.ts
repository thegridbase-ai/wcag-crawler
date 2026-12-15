import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';
import { describe, expect, it } from 'vitest';
import { scanStartErrorMessage } from './scan-start-error';

function httpError(status: number, data: unknown): AxiosError {
  const config = { headers: new AxiosHeaders() };
  const response = { status, data, statusText: '', headers: {}, config } as AxiosResponse;
  return new AxiosError(`Request failed with status code ${status}`, 'ERR_BAD_RESPONSE', config, null, response);
}

describe('scanStartErrorMessage', () => {
  it('explains the hourly limit and suggests signing in when anonymous', () => {
    const message = scanStartErrorMessage(httpError(429, { code: 'scan_rate_limited' }), 'anonymous');
    expect(message).toContain('hourly limit');
    expect(message).toContain('sign in with Google');
  });

  it('does not suggest signing in to a signed-in user', () => {
    expect(scanStartErrorMessage(httpError(429, {}), 'user')).not.toContain('sign in');
  });

  it('points blocked targets at the CLI', () => {
    const error = httpError(400, { error: 'Target URL is not available for public scanning' });
    expect(scanStartErrorMessage(error, 'anonymous')).toContain('npx accesspulse');
  });

  it('asks to check the input on other validation errors', () => {
    expect(scanStartErrorMessage(httpError(400, { error: 'Validation error' }), 'anonymous')).toContain('Check the address');
  });

  it('says the scanner is unreachable when there is no response', () => {
    const error = new AxiosError('Network Error', 'ERR_NETWORK', { headers: new AxiosHeaders() });
    expect(scanStartErrorMessage(error, 'anonymous')).toContain('Can’t reach the scanner');
  });

  it('reports server errors', () => {
    expect(scanStartErrorMessage(httpError(502, ''), 'anonymous')).toContain('ran into an error');
  });

  it('falls back to the generic message for anything else', () => {
    expect(scanStartErrorMessage(new Error('boom'), 'anonymous')).toBe('The scan could not start. Please try again in a moment.');
  });
});
