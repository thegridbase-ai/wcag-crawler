import { useEffect } from 'react';

const SUFFIX = 'AccessPulse';

/** Give every route its own page title (WCAG 2.4.2). */
export function useDocumentTitle(title: string | null) {
  useEffect(() => {
    if (title) document.title = `${title} · ${SUFFIX}`;
  }, [title]);
}
