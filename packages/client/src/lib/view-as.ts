import { clientPolicyForRole, type AccessRole, type ClientTierPolicy } from './tier-policy';

export const REPORT_PACKS = [
  { pages: 25, price: 29 },
  { pages: 100, price: 79 },
  { pages: 500, price: 149 },
] as const;

export type ReportPack = (typeof REPORT_PACKS)[number];

/** Which version of the product an admin is looking at. The server ignores it for everyone else. */
export type ViewAs = 'admin' | 'visitor' | `buyer-${ReportPack['pages']}`;

const STORAGE_KEY = 'accesspulse-view-as';

function getSessionStorage(): Storage | null {
  return typeof sessionStorage === 'undefined' ? null : sessionStorage;
}

export function packByPages(pages: number | string | null): ReportPack | undefined {
  return REPORT_PACKS.find(pack => String(pack.pages) === String(pages));
}

export function buyerPack(viewAs: ViewAs | null): ReportPack | undefined {
  return viewAs?.startsWith('buyer-') ? packByPages(viewAs.slice('buyer-'.length)) : undefined;
}

export const viewAsStorage = {
  get(): ViewAs {
    const stored = getSessionStorage()?.getItem(STORAGE_KEY) as ViewAs | null | undefined;
    return stored === 'visitor' || (stored && buyerPack(stored)) ? stored : 'admin';
  },
  set(viewAs: ViewAs): void {
    if (viewAs === 'admin') this.clear();
    else getSessionStorage()?.setItem(STORAGE_KEY, viewAs);
  },
  clear(): void {
    getSessionStorage()?.removeItem(STORAGE_KEY);
  },
};

export function roleForView(role: AccessRole, viewAs: ViewAs | null): AccessRole {
  if (role !== 'admin' || !viewAs || viewAs === 'admin') return role;
  return viewAs === 'visitor' ? 'anonymous' : 'user';
}

export function policyForView(role: AccessRole, viewAs: ViewAs | null): ClientTierPolicy {
  const pack = role === 'admin' ? buyerPack(viewAs) : undefined;
  if (pack) return { maxPages: pack.pages, defaultPages: pack.pages, maxDepth: 5, concurrency: 2, allowAuthentication: false };
  return clientPolicyForRole(roleForView(role, viewAs));
}
