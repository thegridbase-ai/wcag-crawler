import { chromium } from 'playwright';
import { fixGuideFor } from '../standards/fix-guides.js';
import type { FullReport } from './report.service.js';

/** Renders report HTML to a Letter-size PDF with a throwaway browser. */
export async function renderPdf(html: string): Promise<Buffer> {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle' });
    // Paper has nothing to click, so collapsed sections are printed open.
    await page.evaluate(() => document.querySelectorAll('details').forEach(details => { details.open = true; }));
    return await page.pdf({
      format: 'Letter',
      printBackground: true,
      margin: { top: '1cm', right: '1cm', bottom: '1cm', left: '1cm' },
    });
  } finally {
    await browser.close();
  }
}

export function generateFixReportMarkdown(report: FullReport | null): string {
  if (!report) return '';

  const { scan, summary, sharedComponents, pageSpecificIssues } = report;
  const hostname = new URL(scan.root_url).hostname;
  const lines: string[] = [];

  lines.push(`# Accessibility Fix Report — ${hostname}`);
  lines.push('');
  lines.push(`**Site:** ${scan.root_url}`);
  lines.push(`**Score:** ${summary.score}/100`);
  lines.push(`**Pages scanned:** ${summary.totalPages}`);
  lines.push(`**Total issues:** ${summary.totalIssuesDeduplicated} unique (${summary.totalIssuesRaw} raw)`);
  lines.push(`**Breakdown:** ${summary.bySeverity.critical} critical, ${summary.bySeverity.serious} serious, ${summary.bySeverity.moderate} moderate, ${summary.bySeverity.minor} minor`);
  lines.push('');
  lines.push(`> This report is structured for AI-assisted fixing. Each issue includes the exact CSS selector, the broken HTML, WCAG criteria, and step-by-step fix instructions. Feed this file to Claude AI or any code assistant to get precise fixes.`);
  lines.push('');
  lines.push(`---`);
  lines.push('');

  // --- SHARED COMPONENTS ---
  if (sharedComponents.length > 0) {
    lines.push(`## Shared Component Issues`);
    lines.push('');
    lines.push(`These issues appear in shared/repeated components (header, nav, footer) across multiple pages. **Fix once, fix everywhere.**`);
    lines.push('');

    for (const comp of sharedComponents) {
      if (comp.issues.length === 0) continue;

      lines.push(`### ${comp.label}`);
      lines.push(`Affects **${comp.pageCount} pages**`);
      lines.push('');

      for (const issue of comp.issues) {
        const fix = fixGuideFor(issue.ruleId);
        const impactEmoji = issue.impact === 'critical' ? '[CRITICAL]' : issue.impact === 'serious' ? '[SERIOUS]' : issue.impact === 'moderate' ? '[MODERATE]' : '[MINOR]';

        lines.push(`#### ${impactEmoji} ${issue.ruleId}: ${issue.description}`);
        lines.push('');
        lines.push(`- **Severity:** ${issue.impact}`);
        if (issue.wcagCriteria.length > 0) {
          lines.push(`- **WCAG:** ${issue.wcagCriteria.map(c => `SC ${c}`).join(', ')}`);
        }
        lines.push(`- **Selector:** \`${issue.target}\``);
        lines.push(`- **Affects:** ${issue.affectedPages} pages`);
        if (issue.affectedPageUrls && issue.affectedPageUrls.length > 0) {
          const urlsToShow = issue.affectedPageUrls.slice(0, 5);
          for (const url of urlsToShow) {
            lines.push(`  - ${url}`);
          }
          if (issue.affectedPageUrls.length > 5) {
            lines.push(`  - ...and ${issue.affectedPageUrls.length - 5} more`);
          }
        }
        lines.push('');

        if (issue.htmlSnippet) {
          lines.push(`**Current HTML (broken):**`);
          lines.push('```html');
          lines.push(issue.htmlSnippet);
          lines.push('```');
          lines.push('');
        }

        if (fix) {
          lines.push(`**Problem:** ${fix.problem}`);
          lines.push('');
          lines.push(`**How to fix:** ${fix.solution}`);
          lines.push('');
          lines.push(`**Example fix:**`);
          lines.push('```html');
          lines.push(`<!-- Before (wrong) -->`);
          lines.push(fix.before);
          lines.push('');
          lines.push(`<!-- After (correct) -->`);
          lines.push(fix.after);
          lines.push('```');
        } else {
          lines.push(`**Reference:** ${issue.helpUrl}`);
        }

        lines.push('');
        lines.push(`---`);
        lines.push('');
      }
    }
  }

  // --- PAGE-SPECIFIC ISSUES ---
  if (pageSpecificIssues.length > 0) {
    lines.push(`## Page-Specific Issues`);
    lines.push('');
    lines.push(`These issues are unique to specific pages.`);
    lines.push('');

    // Group by URL path pattern to help identify files
    for (const page of pageSpecificIssues) {
      if (page.issues.length === 0) continue;

      const urlPath = (() => {
        try { return new URL(page.url).pathname; } catch { return page.url; }
      })();

      // Try to guess the file path from URL
      const guessedFile = guessFilePath(urlPath);

      lines.push(`### Page: ${page.title || urlPath}`);
      lines.push(`- **URL:** ${page.url}`);
      if (guessedFile) {
        lines.push(`- **Likely file:** \`${guessedFile}\``);
      }
      lines.push(`- **Issues:** ${page.issueCount}`);
      lines.push('');

      // Group issues by rule for cleaner output
      const issuesByRule = new Map<string, typeof page.issues>();
      for (const issue of page.issues) {
        const key = issue.ruleId;
        if (!issuesByRule.has(key)) {
          issuesByRule.set(key, []);
        }
        issuesByRule.get(key)!.push(issue);
      }

      for (const [ruleId, ruleIssues] of issuesByRule) {
        const first = ruleIssues[0];
        const fix = fixGuideFor(ruleId);
        const impactEmoji = first.impact === 'critical' ? '[CRITICAL]' : first.impact === 'serious' ? '[SERIOUS]' : first.impact === 'moderate' ? '[MODERATE]' : '[MINOR]';

        lines.push(`#### ${impactEmoji} ${ruleId}: ${first.description}`);
        lines.push('');
        lines.push(`- **Severity:** ${first.impact}`);
        if (first.wcagCriteria.length > 0) {
          lines.push(`- **WCAG:** ${first.wcagCriteria.map(c => `SC ${c}`).join(', ')}`);
        }
        lines.push(`- **Occurrences on this page:** ${ruleIssues.length}`);
        lines.push('');

        // Show each occurrence with selector and HTML
        for (let i = 0; i < ruleIssues.length; i++) {
          const issue = ruleIssues[i];
          if (ruleIssues.length > 1) {
            lines.push(`**Occurrence ${i + 1}:**`);
          }
          lines.push(`- Selector: \`${issue.target}\``);
          if (issue.htmlSnippet) {
            lines.push('```html');
            lines.push(issue.htmlSnippet);
            lines.push('```');
          }
          if (issue.failureSummary && !fix) {
            lines.push(`- Fix hint: ${issue.failureSummary}`);
          }
          lines.push('');
        }

        if (fix) {
          lines.push(`**How to fix:** ${fix.solution}`);
          lines.push('');
          lines.push(`**Example:**`);
          lines.push('```html');
          lines.push(`<!-- Before -->`);
          lines.push(fix.before);
          lines.push(`<!-- After -->`);
          lines.push(fix.after);
          lines.push('```');
          lines.push('');
        }

        lines.push(`---`);
        lines.push('');
      }
    }
  }

  // --- SUMMARY TABLE ---
  lines.push(`## Quick Reference: All Issues by Rule`);
  lines.push('');
  lines.push(`| Rule | Severity | Count | Description |`);
  lines.push(`|------|----------|-------|-------------|`);

  const allIssues = [
    ...sharedComponents.flatMap(c => c.issues),
    ...pageSpecificIssues.flatMap(p => p.issues),
  ];
  const ruleMap = new Map<string, { count: number; impact: string; desc: string }>();
  for (const issue of allIssues) {
    const existing = ruleMap.get(issue.ruleId);
    if (!existing) {
      ruleMap.set(issue.ruleId, { count: 1, impact: issue.impact, desc: issue.description });
    } else {
      existing.count++;
    }
  }
  const sortedRules = [...ruleMap.entries()].sort((a, b) => {
    const order: Record<string, number> = { critical: 0, serious: 1, moderate: 2, minor: 3 };
    const diff = (order[a[1].impact] ?? 4) - (order[b[1].impact] ?? 4);
    return diff !== 0 ? diff : b[1].count - a[1].count;
  });
  for (const [ruleId, info] of sortedRules) {
    lines.push(`| ${ruleId} | ${info.impact} | ${info.count} | ${info.desc} |`);
  }
  lines.push('');

  return lines.join('\n');
}

function guessFilePath(urlPath: string): string | null {
  const path = urlPath.replace(/\/$/, '') || '/index';

  // Common web framework patterns
  const patterns: Array<{ match: RegExp; template: (m: RegExpMatchArray) => string }> = [
    // JSP: /path/page.action or /path/page.do -> WEB-INF/jsp/path/page.jsp
    { match: /^(.+)\.(action|do)$/, template: (m) => `WEB-INF/jsp${m[1]}.jsp` },
    // JSF: /path/page.jsf or .xhtml -> /path/page.xhtml
    { match: /^(.+)\.(jsf)$/, template: (m) => `${m[1]}.xhtml` },
    // PHP: /path/page -> /path/page.php
    { match: /^(\/[^.]+)$/, template: (m) => `${m[1]}.php or ${m[1]}.jsp or ${m[1]}/index.html` },
    // Direct file references
    { match: /^(.+\.(html|htm|php|jsp|aspx|cshtml))$/, template: (m) => m[1] },
  ];

  for (const p of patterns) {
    const m = path.match(p.match);
    if (m) return p.template(m);
  }

  return null;
}
