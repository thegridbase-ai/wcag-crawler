export type AccessRole = 'anonymous' | 'user' | 'admin';

export interface ClientTierPolicy {
  /** Page-count cap. `null` means unlimited (admin), mirroring the server. */
  maxPages: number | null;
  /** What a new scan starts with. An admin has no cap but still starts small. */
  defaultPages: number;
  maxDepth: number;
  concurrency: number;
  allowAuthentication: boolean;
}

const POLICIES: Record<AccessRole, ClientTierPolicy> = {
  anonymous: { maxPages: 10, defaultPages: 10, maxDepth: 2, concurrency: 1, allowAuthentication: false },
  user: { maxPages: 50, defaultPages: 50, maxDepth: 3, concurrency: 2, allowAuthentication: false },
  admin: { maxPages: null, defaultPages: 10, maxDepth: 5, concurrency: 3, allowAuthentication: true },
};

/** Largest page limit the server accepts; anything above needs "no limit". */
export const LARGEST_PAGE_LIMIT = 500;

/** A usable page limit from whatever was typed; null (no limit) only where the policy allows it. */
export function pageLimitFor(policy: ClientTierPolicy, requested: number | null | undefined): number | null {
  if (requested === null && policy.maxPages === null) return null;
  const largest = policy.maxPages ?? LARGEST_PAGE_LIMIT;
  return Math.min(Math.max(1, Math.floor(requested || policy.defaultPages)), largest);
}

export function clientPolicyForRole(role: AccessRole): ClientTierPolicy {
  return POLICIES[role];
}
