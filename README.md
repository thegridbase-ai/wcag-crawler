<div align="center">

<img src="packages/client/public/favicon.svg" alt="" width="72" height="72" />

# AccessPulse: free WCAG & ADA website accessibility checker

**Crawl a whole website and test it against WCAG 2.0, 2.1 or 2.2 at level A, AA or AAA.**<br />
axe-core plus real keyboard, focus, reflow and text-spacing tests, a criterion-by-criterion conformance report and a draft VPAT.

[![Live demo](https://img.shields.io/badge/Try%20it-wcag.thegridbase.com-c6f432?style=for-the-badge&labelColor=111111)](https://wcag.thegridbase.com)
[![WCAG 2.0 · 2.1 · 2.2](https://img.shields.io/badge/WCAG-2.0%20%C2%B7%202.1%20%C2%B7%202.2-111111?style=for-the-badge)](https://www.w3.org/WAI/WCAG22/quickref/)
[![npm: accesspulse](https://img.shields.io/npm/v/accesspulse?style=for-the-badge&label=npm&color=111111)](https://www.npmjs.com/package/accesspulse)
[![License: MIT](https://img.shields.io/badge/License-MIT-111111?style=for-the-badge)](LICENSE)
[![GitHub Stars](https://img.shields.io/github/stars/thegridbase-ai/wcag-crawler?style=for-the-badge&logo=github&color=111111)](https://github.com/thegridbase-ai/wcag-crawler/stargazers)

[**Try it free**](https://wcag.thegridbase.com) · [`npx accesspulse`](#2-from-the-terminal-or-ci-cli) · [GitHub Action](#3-in-ci-github-action) · [What it tests](#what-it-tests) · [Self-host](#4-self-host) · [Report a bug](https://github.com/thegridbase-ai/wcag-crawler/issues)

<br />

<img src="docs/screenshots/home.png" alt="AccessPulse home page: URL field, WCAG version picker (2.0, 2.1, 2.2), level picker (A, AA, AAA), keyboard and reflow test toggle, and a preview grid of WCAG 2.2 success criteria" width="900" />

</div>

---

## Why AccessPulse

Most accessibility scanners give you a score and a long list of axe-core results. That has two problems:

1. **Noise.** A broken header on 50 pages becomes 50 identical findings. AccessPulse fingerprints shared regions (header, nav, footer) and duplicate pages, so you fix **1 problem, not 50 copies**.
2. **False confidence.** Automated rules catch roughly a third of WCAG problems. A site can score 100 and still trap keyboard users or hide focus under a cookie banner. AccessPulse runs the browser tests an auditor would run, and lists **every success criterion** of the standard you picked with an honest status:

| Status | Meaning |
|---|---|
| 🟥 **Fails** | An automated check found a failure; the elements and pages are listed |
| 🟪 **Needs review** | Something was flagged that a person must judge (axe "incomplete", cross-page differences, layout exceptions) |
| 🟩 **No automated failures** | Checks ran and passed; a manual check is still recommended for most criteria |
| 🟦 **Manual test** | No reliable automated signal; a short "how to test by hand" recipe is shown |
| ⬜ **Not applicable** | The feature the criterion covers (video, forms, sign-in) was not found on any scanned page |

---

## Three ways to run it

The web app, the `accesspulse` CLI and the GitHub Action run the same scan engine and produce the same report. They differ in where the browser runs, and so in what they can reach.

```mermaid
flowchart LR
  web["Web app<br/>wcag.thegridbase.com"] --> server["AccessPulse server"]
  cli["CLI<br/>npx accesspulse"] --> engine
  action["GitHub Action<br/>on your CI runner"] --> cli
  server --> engine
  subgraph engine["Same scan engine"]
    direction LR
    crawl["Crawl"] --> scan["Scan"] --> group["Group duplicates"] --> report["Report"]
  end
```

| | Web app | CLI (npm) | GitHub Action |
|---|---|---|---|
| **Start** | Open [wcag.thegridbase.com](https://wcag.thegridbase.com) | `npx accesspulse <url>` | `uses: thegridbase-ai/wcag-crawler@main` |
| **The browser runs on** | AccessPulse's server | Your computer | Your CI runner |
| **Can scan** | Public sites | Anything your machine reaches, including `localhost` and staging | Anything the runner reaches, including the app the job just started |
| **Pages per scan** | 10 (50 signed in) | Up to 500 | Up to 500 (default 50) |
| **You get** | An interactive report with exports | A terminal summary and report files | A job summary, annotations and the reports as an artifact; it can fail the build |
| **Needs** | Nothing | Node.js 20.9+ and Chromium | Nothing; the first run installs Chromium |
| **Good for** | A quick audit, sharing a report, a VPAT draft | Testing before you deploy | Catching regressions on every pull request |

With the CLI and the Action's default local mode, nothing about your site is sent to AccessPulse.

---

## Screenshots of the web app

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/report-overview.png" alt="Report overview: does not conform to WCAG 2.2 AA, 8 criteria failing, 47% automated coverage, status breakdown" /><br /><sub><b>Report overview.</b> Verdict, status breakdown and how much of the standard automation actually covered.</sub></td>
    <td width="50%"><img src="docs/screenshots/conformance-matrix.png" alt="Conformance matrix grouped by the four WCAG principles with a colored tile per success criterion" /><br /><sub><b>Conformance matrix.</b> Every criterion, grouped by Perceivable, Operable, Understandable and Robust.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/criterion-detail.png" alt="Criterion 2.4.7 Focus Visible expanded: failing elements, automated evidence and a manual test recipe" /><br /><sub><b>Criterion detail.</b> Failures, the evidence behind the status and how to test it by hand.</sub></td>
    <td><img src="docs/screenshots/pages-keyboard.png" alt="Pages and keyboard tab: tab stop count, skip link check, reflow width, recorded tab order and a reading order preview" /><br /><sub><b>Pages & keyboard.</b> Recorded Tab order, skip link, reflow width and a simulated reading order per page.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/issues.png" alt="Issues tab: deduplicated findings grouped into shared header, shared footer and per-page issues with severity filters" /><br /><sub><b>Deduplicated issues.</b> Shared components first, then page-specific findings with fix suggestions.</sub></td>
    <td><img src="docs/screenshots/vpat-export.png" alt="Draft accessibility conformance report in VPAT 2.5 style with summary and evaluation methods" /><br /><sub><b>Draft VPAT export.</b> VPAT 2.5 style WCAG tables in HTML or PDF, clearly marked as a draft.</sub></td>
  </tr>
</table>

<p align="center"><img src="docs/screenshots/mobile.png" alt="AccessPulse on a 375 px phone screen: home page and report overview" width="560" /><br /><sub>Works on a phone too (375 px, no horizontal scrolling).</sub></p>

---

## What it tests

Every scan runs [axe-core](https://github.com/dequelabs/axe-core) with only the rule tags of the version and level you chose (for 2.2 AA: `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22a`, `wcag22aa`). With **Keyboard, reflow & focus tests** switched on (the default), each page also goes through these browser-driven checks:

| Test | How it works | WCAG criteria |
|---|---|---|
| **Keyboard walk** | Up to 80 real Tab presses; compares each element's focused and unfocused styles; tries Escape when focus looks stuck | 2.1.1 Keyboard, 2.1.2 No Keyboard Trap, 2.4.3 Focus Order, 2.4.7 Focus Visible, 3.2.1 On Focus |
| **Focus not obscured** | Checks whether sticky headers, cookie banners or chat widgets cover the focused element | 2.4.11 Focus Not Obscured (Minimum), 2.4.12 (Enhanced) |
| **Not keyboard operable** | Finds elements that act as controls (click handlers, interactive roles) but can't take focus | 2.1.1 Keyboard |
| **Skip link & bypass** | Checks the first Tab stop and landmark structure | 2.4.1 Bypass Blocks |
| **Reflow** | Re-renders at 320 × 256 CSS px and points at the element that scrolls sideways; tables, code and maps are flagged for review instead | 1.4.10 Reflow |
| **Text spacing** | Applies line height 1.5, paragraph spacing 2em, letter spacing 0.12em, word spacing 0.16em and reports clipped text | 1.4.12 Text Spacing |
| **Input purpose** | Personal-data fields (name, email, phone, address) without a valid `autocomplete`; `autocomplete="off"` fails | 1.3.5 Identify Input Purpose |
| **Field contrast** | Form field borders under 3:1 against the surrounding background | 1.4.11 Non-text Contrast |
| **Cross-page checks** | Duplicate page titles, navigation order that changes between pages, help links that move or disappear, multiple ways to find pages | 2.4.2, 2.4.5, 3.2.3, 3.2.6 |
| **Inventory** | Media, forms, sign-in fields, navigation and help links, used to mark criteria as *not applicable* | many |
| **Reading order preview** | Simulated screen reader pass with [Guidepup Virtual Screen Reader](https://github.com/guidepup/virtual-screen-reader) on the first 10 pages. Shown as a simulation, never counted as evidence | 1.3.2 (manual aid) |

Scans only load pages and press Tab and Escape. **Nothing is submitted.**

The catalog covers all **86 success criteria of WCAG 2.2** (plus 4.1.1 Parsing for 2.0 and 2.1), each with level, version, principle, automation coverage and a manual test recipe ([`wcag-criteria.ts`](packages/server/src/standards/wcag-criteria.ts)).

---

## How to use it

### 1. In the browser (no install)

1. Open **[wcag.thegridbase.com](https://wcag.thegridbase.com)**.
2. Enter your site's URL.
3. Pick a **WCAG version** (2.0, 2.1, 2.2) and **level** (A, AA, AAA). AA is what most laws and contracts require: 2.1 AA is the ADA Title II rule, 2.2 AA is the current W3C recommendation.
4. Leave **Keyboard, reflow & focus tests** on and press **Run audit**. You can watch pages being crawled and tested live.
5. Read the report:
   - **Conformance**: every criterion with its status. Click a tile for failures, evidence and a manual test recipe.
   - **Issues**: deduplicated findings by severity, with HTML snippets and before/after fixes.
   - **Pages & keyboard**: Tab order, skip link, reflow width and reading order for each page.
6. **Export**: HTML report, PDF, draft VPAT (HTML or PDF), Markdown fix report (paste it into your coding agent) or JSON.

Anonymous scans cover up to 10 pages and 2 levels deep; signing in with Google raises that to 50 pages and 3 levels. No account is needed.

### 2. From the terminal or CI (CLI)

The CLI runs the same crawler and checks on your machine, so `localhost`, preview and staging URLs work and nothing is sent to a hosted server.

```bash
npx playwright install chromium   # once
npx accesspulse https://example.com --wcag 2.2 --format html,json,md
```

It prints a summary, writes the reports to `./accesspulse-report` and exits `1` when a condition you set fails (`--threshold`, `--fail-on-critical`, `--fail-on-criteria`):

<p align="center"><img src="docs/screenshots/cli.png" alt="Terminal running npx accesspulse http://localhost:3000 --wcag 2.2 --fail-on-criteria. It tests 4 pages, groups 6 occurrences into 3 issues, scores 33 out of 100, lists failing criteria 1.1.1 Non-text Content, 1.4.3 Contrast (Minimum) and 4.1.2 Name, Role, Value, writes report.html and report.json, and ends with Result: failed." width="820" /><br /><sub>A demo site on <code>localhost:3000</code>. A nameless menu button in the shared header appears on all 4 pages and is reported once.</sub></p>

The exit code lets it gate a build:

```yaml
- run: npx playwright install --with-deps chromium
- run: npm start &   # the app your job builds
- run: npx --yes wait-on http://localhost:3000
- run: npx accesspulse http://localhost:3000 --fail-on-criteria
- uses: actions/upload-artifact@v7
  if: always()
  with:
    name: accessibility-report
    path: accesspulse-report
```

All options: [packages/cli/README.md](packages/cli/README.md). From a clone of this repository: `pnpm install && pnpm --filter accesspulse build && node packages/cli/dist/accesspulse.js <url>`.

### 3. In CI (GitHub Action)

The Action runs the scanner on the runner, so it can test the app your job just started on `localhost`. It fails the step when a condition you set fails, writes the conformance table to the job summary, adds annotations for failing criteria and uploads the reports as an artifact.

```yaml
name: Accessibility audit
on: [push, pull_request]

jobs:
  a11y:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - run: npm ci && npm run build
      - run: npm start &                                  # your app on localhost:3000
      - run: npx --yes wait-on http://localhost:3000
      - uses: thegridbase-ai/wcag-crawler@main
        with:
          url: 'http://localhost:3000'
          wcag-version: '2.2'     # 2.0, 2.1 or 2.2
          wcag-level: 'AA'        # A, AA or AAA
          threshold: 70           # fail if the issue score is below 70
          fail-on-critical: true  # fail on critical issues
          fail-on-criteria: true  # fail if any success criterion fails automated checks
```

The first run installs the scanner and Chromium on the runner (about a minute on `ubuntu-latest`). Set `mode: hosted` to send a public URL to the hosted API instead (anonymous limits apply).

<p align="center"><img src="docs/screenshots/action-summary.png" alt="GitHub job summary titled AccessPulse: WCAG 2.2 Level AA. A table shows the site http://localhost:3000/, 4 pages tested, score 33 out of 100 and 3 issues after deduplication from 6 occurrences. A severity table follows, then the verdict, a table of failing success criteria with their axe rules and page counts, and the line Failed: 3 success criteria fail automated checks." width="720" /><br /><sub>The job summary for the same demo site. Each failing criterion also becomes an annotation on the run.</sub></p>

| Input | Default | Description |
|---|---|---|
| `url` | *required* | URL to scan |
| `mode` | `local` | `local` (scan on the runner) or `hosted` (hosted API, public URLs only) |
| `wcag-version` | `2.1` | `2.0`, `2.1` or `2.2` |
| `wcag-level` | `AA` | `A`, `AA` or `AAA` |
| `deep-checks` | `true` | Keyboard, reflow, focus, text-spacing, autocomplete and field-contrast tests |
| `max-pages` | `50` | Maximum pages to crawl |
| `max-depth` | `3` | Crawl depth |
| `threshold` | `0` | Minimum issue score to pass (0-100) |
| `fail-on-critical` | `false` | Fail if critical issues are found |
| `fail-on-criteria` | `false` | Fail if any success criterion fails automated checks |
| `report-dir` | `accesspulse-report` | Local mode: where the reports are written |
| `report-formats` | `html,json,md` | Local mode: any of `html`, `json`, `md`, `vpat`, `pdf` |
| `upload-report` | `true` | Local mode: upload the reports as an artifact |
| `artifact-name` | `accesspulse-report` | Local mode: artifact name (give each scan its own when the Action runs more than once) |
| `api-url` | hosted API | Hosted mode: point at your own server |

Outputs: `score`, `total-issues`, `critical-count`, `serious-count`, `moderate-count`, `minor-count`, `failing-criteria` (comma-separated ids), `manual-criteria`, and `report-dir` (local only: hosted scans keep the full report private to the scan's access token).

### 4. Self-host

Requires Node.js 20+ and pnpm.

```bash
git clone https://github.com/thegridbase-ai/wcag-crawler.git
cd wcag-crawler
pnpm install
pnpm --filter server exec playwright install chromium
pnpm db:migrate
pnpm dev
```

Open http://localhost:5173 (app) and http://localhost:3001 (API).

Or with Docker:

```bash
cd docker
docker compose up -d
```

### 5. API

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/scans` | Start a scan (`url`, `config.wcagVersion`, `config.wcagLevel`, `config.deepChecks`, `config.maxPages`, ...) |
| `GET` | `/api/scans/:id` | Scan status and progress |
| `POST` | `/api/scans/:id/cancel` | Cancel a running scan |
| `DELETE` | `/api/scans/:id` | Delete a scan |
| `GET` | `/api/reports/:scanId` | Full report with conformance matrix |
| `GET` | `/api/reports/:scanId/export?format=` | `html`, `pdf`, `vpat`, `vpat-pdf` or `json` |

Anonymous scans return a one-time capability token; send it as `X-Scan-Token` on later requests.

---

## How it works

| Phase | What happens |
|---|---|
| **1. Crawl** | Playwright discovers same-origin pages within the depth and page limits. It follows `robots.txt` and skips redirect duplicates, links that lead to other sites and repeated URL patterns |
| **2. Scan** | axe-core with the chosen WCAG tags, plus the keyboard, reflow, text-spacing, autocomplete, field-contrast and inventory probes on every page |
| **3. Group duplicates** | SHA-256 fingerprints of header, nav, footer, main and body group shared-component issues and content-duplicate pages (`/faq` vs `/faq.action`, `.do`, `.jsf`, query-string variants) |
| **4. Report** | Criterion matrix (fail, review, pass, manual, not applicable), deduplicated issues, page insights, exports and the draft VPAT |

In the web app, progress streams to the browser over Socket.IO and results are stored in SQLite. The CLI uses an in-memory database and writes files.

**Stack:** React 18, TypeScript, Vite, Tailwind CSS, Zustand · Express, Socket.IO, Playwright, @axe-core/playwright, better-sqlite3 · pnpm monorepo (`packages/client`, `packages/server`, `packages/cli`; the CLI bundles the server scan pipeline with esbuild).

---

## Security and limits

The server resolves limits from a verified identity and clamps anything above them.

| Role | Pages | Depth | Concurrency | Target-site login |
|---|---|---|---|---|
| Anonymous | 10 | 2 | 1 | No |
| Signed in with Google | 50 | 3 | 2 | No |
| Allowlisted admin | 100 | 5 | 3 | Yes |

- Scan creation is rate limited, and private or internal network addresses are refused.
- URLs with embedded credentials or credential-like query parameters (`token`, `api_key`, `password`, ...) are rejected.
- Login credentials for authenticated scans are used once and are never stored or returned.

---

## What it can't tell you

Automated checks can show that something fails. They can't prove that a site conforms. Alt-text quality, captions, error messages, time limits, complex widgets and plain-language content still need a person, assistive technology and real users. That's why every criterion is marked as tested, flagged or manual, and why the VPAT export is labeled a **draft**. The reading-order preview is a simulation and is never treated as screen reader evidence.

AccessPulse **does not certify** WCAG, ADA, Section 508 or European Accessibility Act compliance, and it is not legal advice. Use it to find and fix problems quickly and to know exactly what is left to test by hand.

---

## Deployment

<details>
<summary><strong>Client on Vercel</strong></summary>

Import the repo (the root `vercel.json` builds `packages/client`) and set:

```
VITE_API_URL=https://your-server.example
VITE_SOCKET_URL=https://your-server.example
```
</details>

<details>
<summary><strong>Server on Render or Railway</strong></summary>

- **Render:** New > Blueprint picks up `render.yaml` (Docker, `packages/server/Dockerfile`). It redeploys only when `packages/server` changes. Render's free plan has no persistent disk, so scans are lost whenever the server restarts (after a deploy, or after sleeping when idle); add a disk and point `DATABASE_PATH` at it to keep them. On its 512 MB, the scanner restarts its browser between pages and skips the keyboard, reflow and focus tests on a page when memory runs short, and the report says on how many pages that happened.
- **Railway:** connect the repo; `railway.toml` points at the Dockerfile.

| Variable | Description | Example |
|---|---|---|
| `CLIENT_URL` | Allowed frontend origins (comma-separated) | `https://wcag.thegridbase.com` |
| `NODE_ENV` | Environment | `production` |
| `PORT` | Server port | `3001` |
| `MAX_BROWSER_CONCURRENCY` | Most pages tested at once | `1` |
| `MEMORY_LIMIT_MB` | Memory the scanner keeps under; the container's own limit is used when it is lower | `512` |
</details>

---

## Contributing

Issues and pull requests are welcome. Run `pnpm test`, `pnpm lint` and `pnpm build` before opening a PR. New checks live in [`packages/server/src/checks`](packages/server/src/checks) and map to criteria through [`packages/server/src/standards`](packages/server/src/standards).

If AccessPulse helps you, a ⭐ helps other people find it.

## License

[MIT](LICENSE) © [TheGridBase](https://thegridbase.com)

<div align="center"><br /><a href="https://wcag.thegridbase.com"><b>Run a free WCAG audit →</b></a></div>
