import { describe, expect, it } from 'vitest';
import { resolveAuthRuntimeConfig } from '../src/auth/runtime-config.js';

describe('resolveAuthRuntimeConfig', () => {
  it('fails production startup when only one half of the sign-in settings is there', () => {
    expect(() => resolveAuthRuntimeConfig({ NODE_ENV: 'production', GOOGLE_CLIENT_ID: 'client-id' })).toThrow('together');
    expect(() => resolveAuthRuntimeConfig({ NODE_ENV: 'production', ADMIN_EMAILS: 'admin@example.com' })).toThrow('together');
  });

  it('starts without sign-in when neither is set', () => {
    expect(resolveAuthRuntimeConfig({ NODE_ENV: 'production', GOOGLE_CLIENT_ID: '', ADMIN_EMAILS: '' }))
      .toEqual({ googleClientId: '', adminEmails: [] });
  });

  it('normalizes production config and permits an unconfigured local test seam', () => {
    expect(resolveAuthRuntimeConfig({
      NODE_ENV: 'production',
      GOOGLE_CLIENT_ID: ' client-id ',
      ADMIN_EMAILS: ' ADMIN@EXAMPLE.COM ',
    })).toEqual({ googleClientId: 'client-id', adminEmails: ['admin@example.com'] });
    expect(resolveAuthRuntimeConfig({ NODE_ENV: 'test' })).toEqual({
      googleClientId: '', adminEmails: [],
    });
  });
});
