# a11y-crawler (WCAG Crawler) - Current State

**Last Updated:** 2026-12-15
**Status:** Active Development
**Priority:** High

## Active Decisions
- Repository visibility is an on/off switch (2026-12-15: private for a private presentation; the website stays open). Private: Vercel's Hobby plan refuses Git deploys from a private organization repo, so deploy the site with `vercel deploy --prod` from the repo root (a CLI preview deploy worked while private). The red Vercel status on commits is this plan limit, not a build failure. Public again: `gh repo edit --visibility public`, set `REPOSITORY_IS_PUBLIC` to true in `packages/client/src/lib/constants.ts`, push to main
- Monorepo with pnpm workspaces: packages/server (Node.js, Express, Playwright, axe-core) + packages/client (React, Vite, Zustand) + packages/cli (`accesspulse` npm CLI, esbuild bundle of the server scan pipeline)
- Open-source first. The npm package and self-hosted server stay free and complete
- Planned paid product: a one-time full report (25/100/500 pages at $29/$79/$149, unvalidated prices). `/pricing` is public and says "Coming soon"; nothing is on sale, no payment provider exists, and visitors still get the full report for free
- Admin test mode: an admin can view the site as Free visitor or Buyer (`X-View-As`, honoured only for admins in `entitlements/view-as.ts`). The visitor view gets a server-redacted report (`services/report-preview.ts`: all counts, 3 findings in full, downloads return 402) and a test checkout that charges nothing
- Before selling: real payments and stored purchases, a database that survives deploys (Render free wipes SQLite), and a server that can finish 100 to 500 pages (only small scans are measured on 512 MB)
- 4-phase scan pipeline: Crawling -> Scanning -> Analyzing (Dedup) -> Reporting
- 3-layer deduplication: crawler redirect check, scanner body fingerprint, Phase 4/4.5 content-duplicate detection
- SQLite via better-sqlite3 (synchronous, no ORM)
- Deploy: Docker on Render (server), Vercel (client)
- This is the single active product-development focus; Haptic is parked
- Access model: anonymous quick, verified Google user, and exact allowlisted Google admin

## Current Focus
- `accesspulse` CLI and the Action's local mode on branch feature/cli (PR #2, CI green). `accesspulse@0.1.0` published to npm 2026-12-14 from Can's account `cankilic` (2FA auth-and-writes; publishing asks for a browser 2FA step, so Can runs or confirms each publish). 0.1.1 (2026-12-15) carries the fixes from PRs #5 to #9: focus read after motion settles, www redirects, off-site links, robots.txt, smaller axe results, job summary table. Merging PR #2 to main deploys the Vercel client
- Next: merge PR #2, then launch posts (Show HN, awesome-a11y, W3C list), then guidepup #249. Later: npm trusted publishing from a release workflow
- Local auth/ownership implementation is complete; Google OAuth client creation, production env configuration, and coordinated server/client deployment still require explicit approval
- Commercialization trust baseline: repository license and third-party notices; independent auth/security closure review passed with no blocker/high/medium findings

## Blockers
- React Router 7.18.1 closes the prior SPA open-redirect/XSS advisories. Audit still reports GHSA-qwww-vcr4-c8h2 (high), which applies to RSC action mode; this BrowserRouter SPA has no RSC/action APIs. `react-router` 8.3.0 is published, but the matching `react-router-dom` release remains 7.18.1, so forcing only the transitive package would be an unsupported mismatch. Keep this documented exception until a compatible `react-router-dom` fix is published.

## Recent Changes
- 2026-12-15: pages went missing from scans on the 512 MB server (sarasotafl.gov live: 3 of 7 tested, nothing in the report said so). Fixed with `MALLOC_ARENA_MAX=2` in the server image, one retry per failed page in a fresh browser, and `pagesFailed` in the report. Measured under `docker run --memory=512m`, three scans in a row per container: before 6 to 7 of 7 pages with deep checks on 2 to 5; after 7 of 7 in all six scans with deep checks on 5 to 7, no OOM kill. Heavy pages can still lose the deep checks; a 2 GB Render instance is the real fix
- 2026-12-15: release v2.1.0 prepared as a draft for the GitHub Marketplace. Publishing it needs Can: accept the Marketplace Developer Agreement and tick "Publish this Action". After that, point the README and example workflow at the tag instead of `@main`
- 2026-12-15: admin scans start at 10 pages (1 to 500, or "No limit" ticked on purpose). They used to crawl the whole site by default, and with one scan at a time that kept every visitor waiting. The limit is set by the form; the server still accepts `maxPages: null` from admins
- 2026-12-15: scan progress screen rebuilt. It stayed on "Starting... 0%" because the first `scan:status` event is sent before the browser joins the room; `useScanProgress` now merges `GET /api/scans/:id` snapshots with live events (never moving backwards), so reloads and dropped connections recover. Stop asks once, skipped pages are grouped by plain reason
- 2026-12-15: axe-core pinned to 4.14.1 in the lockfile so the Action (lockfile) matches the Render server and npm installs (both resolve the latest 4.x); 4.11.1 had reported an extra 2.5.8 target-size failure on the same page. upload-artifact v7 (Node 24). Job summary's first table has a header row. README: "Three ways to run it" comparison with a Mermaid diagram, CLI terminal and job summary images (real output from a localhost demo site)
- 2026-12-15: scan form explains why a scan could not start (429 hourly limit, blocked private address, unreachable server, ...). A user hit the generic message, most likely from the anonymous 3-per-hour limit used up by test scans from the same IP
- Render free plan has no persistent disk: every deploy (and sleep) wipes SQLite, so running scans and report links die on deploy. render.yaml's buildFilter limits deploys to packages/server changes
- 2026-12-15: the scan that vanished was an out-of-memory restart. Reproduced with the server image under `docker run --memory=512m` (temporary probe workflow): main hit 512 MB and Chromium was OOM-killed in the deep checks on every run. Fix (PR #6): cgroup memory reader (MEMORY_LIMIT_MB fallback), browser restart between pages above 60%, deep checks skipped above 70%, a 200 ms watcher closes the tab at 82% in deep checks / 90% otherwise, and axe `resultTypes: ['violations','incomplete']` (call options() BEFORE withTags(), or the tag filter is lost and target-size stops running). Measured peaks 407-458 MB, no OOM. Site isolation off and a smaller Node heap did not help
- 2026-12-15: government sites as a benchmark (ada.gov, sarasotafl.gov). ada.gov went from 0/100 with 319 focus failures to 54/100 with 1: focus was read 40 ms after Tab, while smooth scrolling was still moving, so `settleMotion` now makes scrolling and transitions instant. Also fixed: `ada.gov` without www tested 1 page and scored 100 (the start page's redirect now sets the origin), links that redirect to another site were reported as this site's pages (now skipped as `offsite:<host>`), and respectRobotsTxt / --ignore-robots did nothing (now in utils/robots.ts; local addresses are exempt)
- 2026-12-15: some sites (scgov.net, Akamai) answer every headless browser with 403; the scan now says so instead of "root URL was skipped". Do not add bot-protection evasion
- Playwright 1.66 across the workspace: `ubuntu-latest` is Ubuntu 26.04, where Playwright 1.58 cannot install Chromium (1.62+ can). The Render image already resolved the latest 1.x via `npm install` without a lockfile
- GitHub Action: new default `mode: local` builds the CLI from the action checkout (pnpm 9, `--filter accesspulse`), installs Chromium, scans on the runner (localhost works) and uploads the reports as an artifact; `mode: hosted` keeps the old API flow. The CLI sets the same step outputs, a job summary and annotations when `GITHUB_ACTIONS=true`. `.github/workflows/action-selftest.yml` runs the action against a fixture site on localhost
- Added `packages/cli` (`accesspulse <url>`): runs crawl, scan, dedup and report locally with an in-memory SQLite DB, plain-line progress on stderr, summary on stdout, html/json/md/vpat/pdf reports, exit codes 0/1/2/130 and the Action's gates (`--threshold`, `--fail-on-critical`, `--fail-on-criteria`). Local runs use the admin network tier so localhost and staging work. Unit + end-to-end tests (local fixture site)
- Extracted the scan pipeline (`services/scan-pipeline.ts`) and report rendering (`services/report-export.ts`) out of the routes; services take a `ScanEventSink` instead of a Socket.IO server; logger output is redirectable (`setLogWriter`)
- Server build now copies `schema.sql` into `dist/db` (docker/Dockerfile self-host images started without it); docker/Dockerfile installs the CLI workspace package
- AccessPulse conformance engine (branch feat/conformance-engine-redesign): WCAG 2.0/2.1/2.2 x A/AA/AAA selection (`wcagLevel`, `deepChecks` config, legacy configs default to 2.1 AA); catalog of all success criteria with automation level and manual recipes (`src/standards`); browser checks beyond axe (`src/checks`: keyboard walk, focus visible/obscured, keyboard trap, context change on focus, reflow 320 px, text spacing, autocomplete 1.3.5, field border contrast 1.4.11, inventory, Guidepup virtual reader preview on first 10 pages); per-page evidence table `page_checks`; criterion-by-criterion conformance matrix and cross-page checks in reports; draft VPAT (`format=vpat|vpat-pdf`) and JSON export; fixed two-digit criterion parsing (1.4.10, 2.4.11 were read as 1.4.1, 2.4.1); GitHub Action inputs wcag-version, wcag-level, deep-checks, fail-on-criteria
- Client restyled to the warm tile-board visual language (light only, flat rounded tiles on #EFEDE8, lime accent, Bricolage Grotesque + Manrope, tokens as CSS custom properties with tile variants); earlier: client redesigned as AccessPulse with self-hosted fonts, landing page with animated criteria grid, report tabs (Conformance, Issues, Pages & keyboard), accessible form controls, per-route titles, skip link
- Added server-verified Google bearer authentication with exact admin allowlist, immutable Google-sub ownership, anonymous capability hashes, admin-only legacy scans, owner-filtered history, report/export/fix/cancel/delete authorization, authorized Socket.IO joins, and role-scoped scan rate limiting. Policies are anonymous 10/2/1, verified user 50/3/2, admin 100/5/3; only admin may use target-site credentials.
- Added public-target SSRF protection at route, browser-request, and exact-IP-pinning local proxy layers; private/reserved IPv4/IPv6, redirects, DNS rebinding, service workers, and non-proxied WebRTC are denied for anonymous/user scans. Added a FIFO scan-job scheduler and scan-ID-scoped cancellation to isolate the existing mutable crawler/scanner services.
- Added Google GIS client UI, session-scoped identity-token storage, per-scan anonymous capability storage, authenticated API/socket requests, owner-aware history, role-aware limits, and header-bearing blob exports. No production OAuth client or deployment was created.
- Migrated React Router 6 to 7.18.1 to close the prior SPA open-redirect/XSS advisories.
- Added an ESLint 9 flat-config quality gate for root JavaScript, client/server TypeScript, React Hooks, and server tests; CI now runs lint before build
- Production dependency-security remediation retains axios ^1.18.1 and parent-scoped pnpm overrides; React Router is now 7.18.1
- Replaced full-compliance marketing language with accurate automated axe-core checks and explicit manual-evaluation limitations
- Added exported-report and client SSR regression tests for automated-testing claims
- Corrected report terminology: deduplicated findings are no longer presented as the same metric as distinct axe rule types
- Added a client SSR regression test for report metric terminology
- Added client Vitest 3.2.6 and upgraded server Vitest to 4.1.10, avoiding CVE-2026-47429 while preserving Vite 5 compatibility
- Smart deduplication system completed (3-layer + Phase 4.5 issue-signature fallback)
- Body fingerprint fallback for sites without `<main>` element
- Per-page axe-core timeout with Promise.race (60s)
- Region fingerprint extraction timeout (10s)

## Tech Debt
- Test env: in sandboxes without DNS, the 10 scan-route tests fail at the public-target DNS check (run with a DNS stub to verify); Playwright needs PLAYWRIGHT_BROWSERS_PATH when the installed Chromium build differs
- Form error testing (3.3.1/3.3.3) needs a domain-ownership verification step before any form submission is allowed
- Integration tests needed for full dedup pipeline
- Multiple edge cases require regression tests: redirect dupes, framework suffixes (.action/.do/.jsf), query param variants, content-identical pages
- Scanner memory management could be improved (sequential browser close)
- Socket.IO pingTimeout at 120s is a workaround, not a fix
- Production client bundle is approximately 718 kB minified and triggers Vite's 500 kB chunk warning
- `crawlerService`/`scannerService` remain process-wide singletons; concurrent scan jobs can overwrite shared browser/config state. Per-job service instances or a serialized durable queue are required before multi-tenant production use
