<div align="center">

# AccessPulse

### Accessibility scans that admit what they can't test.

Crawl a whole site and test it against **WCAG 2.0, 2.1 or 2.2 at level A, AA or AAA**: axe-core plus a real keyboard walk, focus, reflow, text-spacing, autocomplete and field-contrast tests, then a **criterion-by-criterion report** that says what passed, what failed and what still needs a person. Smart deduplication means you fix **1 problem, not 50 duplicates**. (Formerly WCAG Crawler.)

[![WCAG 2.0 · 2.1 · 2.2](https://img.shields.io/badge/WCAG-2.0%20%C2%B7%202.1%20%C2%B7%202.2-c6f432?style=for-the-badge)](https://www.w3.org/WAI/WCAG22/quickref/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![GitHub Stars](https://img.shields.io/github/stars/cankilic-gh/wcag-crawler?style=for-the-badge&logo=github)](https://github.com/cankilic-gh/wcag-crawler)
[![Powered by axe-core](https://img.shields.io/badge/Powered%20by-axe--core-663399?style=for-the-badge)](https://github.com/dequelabs/axe-core)

[Try It Free](https://accesspulse.thegridbase.com) · [Report Bug](https://github.com/cankilic-gh/wcag-crawler/issues) · [GitHub Action](#-github-action)

<br />

<img src="docs/launch/1-hero.png" alt="AccessPulse home page: scan form with WCAG version and level pickers, and a grid of WCAG 2.2 AA criteria" width="800" />

</div>

---

## Why WCAG Crawler?

**96.3% of the top 1 million websites fail WCAG compliance** ([WebAIM 2024](https://webaim.org/projects/million/)). Traditional scanners make this worse by flooding you with duplicate issues.

A site with 50 pages and a broken header? That's **50 identical "missing alt text" reports**. WCAG Crawler groups them into **1 actionable issue**.

```
Traditional Scanner              WCAG Crawler
──────────────────              ────────────

Page 1: Missing alt text         Shared Component: Header
Page 2: Missing alt text         ├── Missing alt text
Page 3: Missing alt text         └── Affects 50 pages
...
Page 50: Missing alt text        = 1 issue to fix

= 50 issues to review
```

**Result:** Less noise. Faster fixes. Happier developers.

### And it is honest about coverage

axe-core finds roughly a third of WCAG problems. A site can score 100/100 and still trap keyboard users, hide focus under a cookie banner, or switch off autocomplete on every field. AccessPulse adds the browser-driven tests an auditor would run, and every report lists each success criterion of your chosen standard with one of five states:

| State | Meaning |
|---|---|
| **Fails** | An automated check found a failure, with the elements and pages |
| **Needs review** | Something was flagged that a person must judge (axe "incomplete", cross-page differences, layout exceptions) |
| **No automated failures** | Checks ran and passed; for most criteria a manual check is still recommended |
| **Manual test** | No reliable automated signal; a short test recipe is shown |
| **Not applicable** | The feature the criterion is about (video, forms, sign-in) was not found on any scanned page |

---

## Features

| Feature | Description |
|---------|-------------|
| **Full Site Crawling** | Automatically discovers and scans all pages within your domain |
| **Choose the standard** | WCAG 2.0, 2.1 or 2.2 at level A, AA or AAA (all 86 criteria of 2.2 catalogued) |
| **Keyboard walk** | Real Tab presses on every page: keyboard traps, unreachable controls, focus with no visible indicator, focus hidden under sticky content, focus that changes the page |
| **Reflow & text spacing** | Re-renders at 320 CSS px and with WCAG text spacing; points at the element that scrolls sideways or gets cut off |
| **Input purpose & field contrast** | Personal-data fields without a valid `autocomplete` (`off` fails 1.3.5) and form borders under 3:1 (1.4.11) |
| **Cross-page checks** | Duplicate page titles, navigation order changes, help links that move or disappear, multiple ways to find pages |
| **Conformance matrix** | Every in-scope criterion with its status, evidence and a manual test recipe |
| **Draft VPAT export** | VPAT 2.5 style WCAG tables in HTML or PDF; automated evidence never becomes "Supports" unless automation decides the criterion |
| **Reading order preview** | Simulated screen reader pass (Guidepup Virtual Screen Reader), clearly marked as a simulation |
| **Smart Deduplication** | Groups shared component issues (header, nav, footer) — 50x less noise |
| **Duplicate Page Detection** | Detects content-identical pages served at different URLs (`.action`, `.do`, `.jsf`) |
| **Real-Time Progress** | Live updates via WebSocket as your site is scanned |
| **Fix Suggestions** | Before/after code examples for every issue |
| **Severity Filtering** | Filter by Critical, Serious, Moderate, or Minor |
| **CI/CD Ready** | GitHub Action for automated accessibility testing in your pipeline |
| **Self-Hostable** | Docker support — run it on your own infrastructure |
| **Privacy-First** | No data leaves your instance. Scan history in localStorage |

---

## Quick Start

### Use the Hosted Version (Fastest)

Go to **[accesspulse.thegridbase.com](https://accesspulse.thegridbase.com)**, enter a URL, and scan. No account needed.

### Self-Host

```bash
# Clone and install
git clone https://github.com/cankilic-gh/wcag-crawler.git
cd wcag-crawler
pnpm install

# Run migrations and start
pnpm db:migrate
pnpm dev
```

Open http://localhost:5173 (frontend) and http://localhost:3001 (API).

### Docker

```bash
cd docker
docker-compose up -d
```

---

## How It Works

### 1. Crawl
Enter a URL. WCAG Crawler uses [Playwright](https://playwright.dev) to discover all linked pages within your domain — respecting depth limits and URL patterns.

### 2. Scan
Each page is tested with [axe-core](https://github.com/dequelabs/axe-core), using only the rules for the selected version and level (for 2.2 AA: `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22a`, `wcag22aa`). axe passes and "needs review" results are stored as evidence too.

### 2b. Test like an auditor
Then, in the same browser page ([`packages/server/src/checks`](packages/server/src/checks)):
- **Keyboard walk**: up to 80 real Tab presses, comparing each element's focused and unfocused styles, checking what covers it, and trying Escape when focus seems stuck
- **Reflow** at 320 × 256 CSS px, separating real failures from tables, code and maps
- **Text spacing** overrides, reporting text that becomes clipped
- **Autocomplete** purpose for fields that collect the user's own details
- **Field border contrast** against the surrounding background
- **Inventory** of media, forms, sign-in fields, navigation and help links, used for "not applicable" decisions and cross-page checks
- **Reading order** preview on the first 10 pages (simulation only)

Nothing is submitted: scans load pages and press Tab and Escape only.

### 3. Deduplicate
This is the magic. WCAG Crawler:
- **Fingerprints DOM regions** (header, nav, footer, main, body) using SHA-256 hashes of normalized HTML structure
- **Groups shared issues** — if 50 pages share the same broken header, you see it once
- **Detects duplicate pages** — `/registration` and `/displayRegistration.action` serving identical content? Merged automatically
- **Catches repeated selectors** — `#search-button` failing on every page? One grouped issue

### 4. Report
Get a conformance matrix per success criterion, plus issue reports with severity filtering, before/after code fixes and WCAG references. Export as HTML, PDF, draft VPAT (HTML/PDF), Markdown fix report for coding agents, or JSON.

---

## GitHub Action

Add WCAG scanning to your CI/CD pipeline:

```yaml
name: Accessibility Audit
on: [push, pull_request]

jobs:
  a11y:
    runs-on: ubuntu-latest
    steps:
      - uses: cankilic-gh/wcag-crawler@main
        with:
          url: 'https://your-site.com'
          wcag-version: '2.2'     # 2.0, 2.1 or 2.2
          wcag-level: 'AA'        # A, AA or AAA
          threshold: 70           # Fail if score < 70
          fail-on-critical: true  # Fail on critical issues
          fail-on-criteria: true  # Fail if any WCAG criterion fails automated checks
```

To test a repository, deploy a preview (Vercel, Netlify, or a local server in the job) and pass its URL. The job summary includes the conformance table.

### Action Inputs

| Input | Default | Description |
|-------|---------|-------------|
| `url` | *required* | URL to scan |
| `max-pages` | `50` | Maximum pages to crawl |
| `max-depth` | `3` | Crawl depth limit |
| `threshold` | `0` | Minimum score to pass (0-100) |
| `fail-on-critical` | `false` | Fail if critical issues found |
| `wcag-version` | `2.1` | `2.0`, `2.1` or `2.2` |
| `wcag-level` | `AA` | `A`, `AA` or `AAA` |
| `deep-checks` | `true` | Keyboard, reflow, focus, text-spacing, autocomplete and field-contrast tests |
| `fail-on-criteria` | `false` | Fail if any success criterion fails automated checks |

Outputs add `failing-criteria` (comma-separated ids) and `manual-criteria` (criteria still needing a person).

---

## Configuration

The server resolves entitlement from a verified principal and clamps numeric
overages. Anonymous users receive a one-time per-scan capability token; signed-in
users can access only scans owned by their immutable Google `sub`. Legacy scans
without an owner or capability are admin-only.

| Role | Pages | Depth | Concurrency | Target-site credentials |
|------|-------|-------|-------------|-------------------------|
| Anonymous | 10 | 2 | 1 | No |
| Verified Google user | 50 | 3 | 2 | No |
| Allowlisted admin | 100 | 5 | 3 | Yes |

Anonymous scan creation is rate-limited by IP; authenticated scan creation is
rate-limited by Google subject. Google ID tokens are verified server-side for
signature, audience, issuer, expiration, immutable `sub`, and verified email.

| Option | Default | Description |
|--------|---------|-------------|
| `maxPages` | Role cap | Maximum pages to crawl |
| `maxDepth` | Role cap | How many links deep to follow |
| `concurrency` | Role cap | Simultaneous page scans |
| `delay` | 500ms | Delay between batches |
| `excludePatterns` | `[]` | URL patterns to skip (e.g., `/logout`, `*.pdf`) |
| `viewport` | 1280x720 | Browser viewport size |

Values above a cap are clamped down to it; absolute request validation bounds
still apply on top. Authentication credentials are used only to log in during a
scan — they are never persisted to the database or returned by the list,
detail, or report APIs.

Embed credentials only in the dedicated authentication fields. URLs containing
userinfo (`user:pass@host`) or credential-like query parameters such as
`token`, `access_token`, `api_key`, `password`, `session`, or `signature` are
rejected at scan creation. Legacy stored URLs and crawler-discovered URLs are
sanitized before persistence, logs, socket events, and report/export output.

---

## API

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/scans` | Start a new scan |
| `GET` | `/api/scans` | List caller-owned scans (admin: all; anonymous: none) |
| `GET` | `/api/scans/:id` | Get owned/capability-authorized scan details |
| `DELETE` | `/api/scans/:id` | Delete a scan |
| `POST` | `/api/scans/:id/cancel` | Cancel a running scan |
| `GET` | `/api/reports/:scanId` | Get full report |
| `GET` | `/api/reports/:scanId/export` | Export as HTML |

---

## Tech Stack

```
Frontend          Backend           Infrastructure
─────────         ───────           ──────────────
React 18          Express           Docker
TypeScript 5      Playwright        Railway / Render
Vite              axe-core          Vercel (client)
Tailwind CSS      SQLite            Socket.IO
Zustand           Node.js 20+
```

---

## Who Is This For?

**Government agencies** — Support your Section 508 and European Accessibility Act (EAA) efforts by surfacing common issues early with automated scanning (see [Automated Testing Limitations](#automated-testing-limitations)).

**Web agencies** — Offer accessibility audits to clients. Generate professional reports in minutes.

**Enterprise** — Reduce accessibility risk by catching common, ADA-related barriers before they ship. Scan hundreds of pages at once.

**Developers** — Integrate into CI/CD. Catch accessibility regressions before they ship.

---

## Automated Testing Limitations

AccessPulse runs [axe-core](https://github.com/dequelabs/axe-core) plus its own browser-driven checks. Together they still cover only part of WCAG: meaningful alt-text quality, captions, error messages, time limits, complex widgets and content clarity all require human judgment and testing with assistive technologies and real users. That is why every report marks each criterion as tested, flagged, or manual, and why the VPAT export is a draft. The reading-order preview is a simulation and never counts as screen reader evidence.

As a result, WCAG Crawler:

- **Does not certify** WCAG 2.1, Section 508, or European Accessibility Act (EAA) compliance
- **Does not replace** manual evaluation by a qualified accessibility expert
- **Is not** legal proof of compliance or a guarantee against accessibility-related claims

Use these reports to find and fix common issues quickly and to track progress over time — then complement them with manual audits and usability testing for broader coverage.

---

## Deployment

<details>
<summary><strong>Frontend — Vercel</strong></summary>

```bash
cd packages/client
vercel --prod
```

Set environment variables:
```
VITE_API_URL=https://your-backend.up.railway.app
VITE_SOCKET_URL=https://your-backend.up.railway.app
```
</details>

<details>
<summary><strong>Backend — Railway</strong></summary>

1. Go to [railway.app](https://railway.app) and connect your GitHub repo
2. Railway auto-detects the Dockerfile
3. Add env vars: `CLIENT_URL`, `NODE_ENV=production`
4. Generate domain on port `3001`
</details>

<details>
<summary><strong>Backend — Render</strong></summary>

1. Go to [render.com](https://render.com) and connect your repo
2. Click "New" > "Blueprint" (auto-detects `render.yaml`)
3. Or manually: Web Service > Docker > Dockerfile path: `docker/Dockerfile`
</details>

<details>
<summary><strong>Environment Variables</strong></summary>

| Variable | Description | Example |
|----------|-------------|---------|
| `CLIENT_URL` | Frontend URL (CORS) | `https://wcag.thegridbase.com` |
| `NODE_ENV` | Environment | `production` |
| `PORT` | Server port | `3001` |
</details>

---

## Need Continuous Monitoring?

> Need continuous monitoring, team dashboards, and automated alerts? Check out **[AccessPulse](https://accesspulse.thegridbase.com)** — our managed platform built on this engine.

---

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

If you find WCAG Crawler useful, consider giving it a star — it helps others discover the project.

---

## License

MIT © [TheGridBase](https://thegridbase.com)

---

<div align="center">

**[Try WCAG Crawler Free](https://wcag.thegridbase.com)** · **[AccessPulse — Managed Monitoring](https://accesspulse.thegridbase.com)**

Built for web accessibility.

</div>
