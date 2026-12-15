import { isAxiosError } from 'axios';
import type { AccessRole } from './tier-policy';

const BLOCKED_TARGET = 'Target URL is not available for public scanning';

export function scanStartErrorMessage(error: unknown, role: AccessRole): string {
  if (!isAxiosError(error)) {
    return 'The scan could not start. Please try again in a moment.';
  }
  if (!error.response) {
    return 'Can’t reach the scanner. It may be waking up or restarting, so try again in a minute.';
  }

  const status = error.response.status;
  const serverMessage = (error.response.data as { error?: unknown } | undefined)?.error;

  if (status === 429) {
    return role === 'anonymous'
      ? 'You’ve reached the hourly limit for free scans from this network. Try again later, or sign in with Google for a higher limit.'
      : 'You’ve reached your hourly scan limit. Please try again later.';
  }
  if (status === 400 && serverMessage === BLOCKED_TARGET) {
    return 'This address can’t be scanned from the public scanner because it is private, internal or blocked. To test local or staging sites, run npx accesspulse <url> on your machine.';
  }
  if (status === 400) {
    return 'Check the address and the scan settings, then try again.';
  }
  if (status === 403) {
    return 'Scanning behind a login is not available for your account.';
  }
  if (status === 428) {
    return 'This page is out of date. Reload it and try again.';
  }
  if (status >= 500) {
    return 'The scanner ran into an error. Please try again in a moment.';
  }
  return 'The scan could not start. Please try again in a moment.';
}
