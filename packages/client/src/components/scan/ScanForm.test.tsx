import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { ScanForm } from './ScanForm';
import { AuthContext } from '../../contexts/AuthContext';
import { clientPolicyForRole, pageLimitFor } from '../../lib/tier-policy';
import type { ViewAs } from '../../lib/view-as';
import type { EntitlementTier } from '../../types';

function render(props: { defaultShowAdvanced?: boolean } = {}) {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={['/']}>
      <ScanForm {...props} />
    </MemoryRouter>,
  );
}

function renderAs(role: EntitlementTier, props: { defaultShowAdvanced?: boolean } = {}, viewAs: ViewAs = 'admin') {
  return renderToStaticMarkup(
    <AuthContext.Provider
      value={{
        state: { authenticated: role !== 'anonymous', role },
        role,
        viewAs: role === 'admin' ? viewAs : null,
        setViewAs: () => {},
        loading: false,
        configured: false,
        googleReady: false,
        renderGoogleButton: () => {},
        signOut: () => {},
      }}
    >
      <MemoryRouter initialEntries={['/']}>
        <ScanForm {...props} />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('ScanForm quick-scan limits', () => {
  it('discloses the page limit and the standard up front (no hidden clamp)', () => {
    const markup = render();

    // The anonymous limit and the standard must be visible before any scan runs.
    expect(markup).toContain('Checks up to 10 pages against WCAG 2.1 AA, the usual accessibility standard.');

    // Must not advertise a 100-page reach the server will silently clamp.
    expect(markup).not.toMatch(/up to 100 pages/i);
  });

  it('caps the advanced range inputs at the anonymous limits (10 pages / depth 2)', () => {
    const markup = render({ defaultShowAdvanced: true });

    // Max Pages range input is capped at 10, never 50 or 100.
    expect(markup).toMatch(/max="10"/);
    expect(markup).not.toMatch(/max="50"/);
    expect(markup).not.toMatch(/max="100"/);

    // Max Depth range input is capped at 2, never 3 or 5.
    expect(markup).toMatch(/max="2"/);
    expect(markup).not.toMatch(/max="3"/);
    expect(markup).not.toMatch(/max="5"/);

    // The visible end-of-range scale labels reflect the caps, not the old values.
    expect(markup).not.toContain('<span>100</span>');
    expect(markup).not.toContain('<span>5</span>');
  });
});

describe('ScanForm first view', () => {
  it('asks for the address only and keeps the settings under Options', () => {
    const markup = render();
    expect(markup).toContain('Website address');
    expect(markup).not.toContain('WCAG version');
    expect(render({ defaultShowAdvanced: true })).toContain('WCAG version');
  });
});

describe('ScanForm signed-in (user) limits', () => {
  it('discloses the 50-page user reach', () => {
    const markup = renderAs('user');

    expect(markup).toMatch(/up to 50 pages/i);
    expect(markup).not.toMatch(/unlimited/i);
  });

  it('caps the advanced range inputs at the user limits (50 pages / depth 3)', () => {
    const markup = renderAs('user', { defaultShowAdvanced: true });

    expect(markup).toContain('max="50"');
    expect(markup).toMatch(/max="3"/);
    expect(markup).not.toContain('max="100"');
  });
});

describe('ScanForm admin page limit', () => {
  it('starts an admin at 10 pages instead of the whole site', () => {
    const markup = renderAs('admin');

    expect(markup).toMatch(/up to 10 pages/i);
    expect(markup).not.toMatch(/no page limit|unlimited/i);
  });

  it('lets an admin raise the limit or turn it off', () => {
    const markup = renderAs('admin', { defaultShowAdvanced: true });

    expect(markup).toMatch(/<input[^>]*type="number"[^>]*max="500"[^>]*value="10"/);
    expect(markup).toContain('No limit');
    expect(markup).toMatch(/max="5"/);
  });

  it('offers "no limit" to admins only', () => {
    expect(renderAs('user', { defaultShowAdvanced: true })).not.toContain('No limit');
    expect(renderAs('admin', { defaultShowAdvanced: true }, 'visitor')).not.toContain('No limit');
  });

  it('never sends an empty or out-of-range limit', () => {
    const admin = clientPolicyForRole('admin');
    expect(pageLimitFor(admin, undefined)).toBe(10);
    expect(pageLimitFor(admin, NaN)).toBe(10);
    expect(pageLimitFor(admin, 9000)).toBe(500);
    expect(pageLimitFor(admin, -3)).toBe(1);
    expect(pageLimitFor(admin, null)).toBeNull();
    expect(pageLimitFor(clientPolicyForRole('user'), null)).toBe(50);
  });
});

describe('ScanForm in the admin test mode', () => {
  it('shows the limits of the version being viewed', () => {
    const visitor = renderAs('admin', {}, 'visitor');
    expect(visitor).toMatch(/up to 10 pages/i);
    expect(visitor).not.toMatch(/unlimited/i);
    expect(renderAs('admin', {}, 'buyer-100')).toMatch(/Your full report covers up to 100 pages/i);
  });
});
