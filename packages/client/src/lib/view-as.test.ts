import { beforeEach, describe, expect, it, vi } from 'vitest';
import { accessHeadersForScan } from './access-headers';
import { authTokenStorage } from './auth-token-storage';
import { policyForView, roleForView, viewAsStorage } from './view-as';

const data = new Map<string, string>();

beforeEach(() => {
  data.clear();
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
    removeItem: (key: string) => { data.delete(key); },
  });
});

describe('admin view switch', () => {
  it('sends the chosen view only with a signed-in request', () => {
    viewAsStorage.set('visitor');
    expect(accessHeadersForScan()).toEqual({});
    authTokenStorage.set('google-id-token');
    expect(accessHeadersForScan()).toEqual({ Authorization: 'Bearer google-id-token', 'X-View-As': 'visitor' });
    viewAsStorage.set('admin');
    expect(accessHeadersForScan()).toEqual({ Authorization: 'Bearer google-id-token' });
  });

  it('falls back to the admin view for an unknown stored value', () => {
    data.set('accesspulse-view-as', 'buyer-7');
    expect(viewAsStorage.get()).toBe('admin');
  });

  it('mirrors the server limits of each view', () => {
    expect(policyForView('admin', 'admin').maxPages).toBeNull();
    expect(policyForView('admin', 'visitor')).toMatchObject({ maxPages: 10, maxDepth: 2 });
    expect(policyForView('admin', 'buyer-100')).toMatchObject({ maxPages: 100, maxDepth: 5, allowAuthentication: false });
  });

  it('changes nothing for other roles', () => {
    expect(roleForView('user', 'visitor')).toBe('user');
    expect(policyForView('user', 'buyer-500').maxPages).toBe(50);
    expect(policyForView('anonymous', null).maxPages).toBe(10);
  });
});
