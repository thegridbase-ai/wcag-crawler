import { getDatabase } from '../db/database.js';
import type { KeyboardSummary, ReviewItem } from '../checks/deep-checks.js';
import type { PageInventory } from '../checks/page-probes.js';

/** Evidence gathered for one page, used to build the criterion-by-criterion conformance matrix. */
export interface PageCheckData {
  /** Check ids that ran on the page ('axe', 'keyboard', 'reflow', ...). */
  ran: string[];
  /** Criteria with at least one passing axe rule on the page. */
  axePassed: string[];
  /** Criteria whose axe rules were inapplicable (nothing to test) on the page. */
  axeInapplicable: string[];
  /** axe "incomplete" results and extra-check items a person must review. */
  reviews: ReviewItem[];
  inventory: PageInventory | null;
  keyboard: KeyboardSummary | null;
  reflow: { overflow: boolean; scrollWidth: number } | null;
  readingOrder: string[] | null;
}

export interface PageCheckRow {
  page_id: string;
  scan_id: string;
  data: PageCheckData;
}

export const PageCheckModel = {
  upsert(pageId: string, scanId: string, data: PageCheckData): void {
    const db = getDatabase();
    db.prepare(`
      INSERT INTO page_checks (page_id, scan_id, data) VALUES (?, ?, ?)
      ON CONFLICT(page_id) DO UPDATE SET data = excluded.data
    `).run(pageId, scanId, JSON.stringify(data));
  },

  findByScanId(scanId: string): PageCheckRow[] {
    const db = getDatabase();
    const rows = db.prepare('SELECT page_id, scan_id, data FROM page_checks WHERE scan_id = ?')
      .all(scanId) as Array<{ page_id: string; scan_id: string; data: string }>;
    const out: PageCheckRow[] = [];
    for (const row of rows) {
      try {
        out.push({ page_id: row.page_id, scan_id: row.scan_id, data: JSON.parse(row.data) as PageCheckData });
      } catch {
        // Ignore a corrupt row rather than failing the whole report.
      }
    }
    return out;
  },
};
