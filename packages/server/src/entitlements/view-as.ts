import type { Request } from 'express';
import type { Principal } from '../auth/principal.js';
import { ANONYMOUS_POLICY, policyForPrincipal, type EntitlementPolicy } from './policy.js';

/**
 * Purchase preview: an admin can see the product as a free visitor or as a
 * buyer would once sales open. Nobody else can switch, and no payment exists.
 */
export const REPORT_PACKS = [25, 100, 500] as const;
export type ReportPack = (typeof REPORT_PACKS)[number];

export type ViewAs = { kind: 'visitor' } | { kind: 'buyer'; pages: ReportPack };
export type ReportAccess = 'full' | 'preview';

export const VIEW_AS_HEADER = 'X-View-As';

/** Accepts `visitor` or `buyer-<pack>`; null for any non-admin or unknown value. */
export function resolveViewAs(principal: Principal, header: string | undefined): ViewAs | null {
  if (principal.kind !== 'admin' || !header) return null;
  if (header === 'visitor') return { kind: 'visitor' };
  const pages = REPORT_PACKS.find(pack => header === `buyer-${pack}`);
  return pages ? { kind: 'buyer', pages } : null;
}

export function viewAsOf(req: Request, principal: Principal): ViewAs | null {
  return resolveViewAs(principal, req.header(VIEW_AS_HEADER));
}

export function reportAccessFor(viewAs: ViewAs | null): ReportAccess {
  return viewAs?.kind === 'visitor' ? 'preview' : 'full';
}

export function policyForView(principal: Principal, viewAs: ViewAs | null): EntitlementPolicy {
  if (!viewAs) return policyForPrincipal(principal);
  if (viewAs.kind === 'visitor') return ANONYMOUS_POLICY;
  return {
    tier: 'user',
    maxPages: viewAs.pages,
    maxDepth: 5,
    maxConcurrency: 2,
    allowAuthentication: false,
  };
}
