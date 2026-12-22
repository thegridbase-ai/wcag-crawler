# Contributing

Bug reports, ideas and pull requests are welcome.

## Report a wrong result

[Open an issue](https://github.com/thegridbase-ai/wcag-crawler/issues) with the page address, what AccessPulse said and what you expected. A wrong result is the most useful thing you can report.

## Set up

You need Node.js 20.9 or newer and pnpm 9.

```bash
pnpm install
pnpm --filter server exec playwright install chromium
pnpm dev
```

The website opens at http://localhost:5173 and uses the server at http://localhost:3001.

Before you open a pull request:

```bash
pnpm lint
pnpm test
pnpm build
```

## Where things are

| Folder | What is in it |
|---|---|
| `packages/client` | The website (React, Vite, Tailwind CSS) |
| `packages/server` | The scanner and its API (Express, Playwright, axe-core, SQLite) |
| `packages/cli` | The `accesspulse` command. It bundles the scanner from `packages/server` |
| `action` | The GitHub Action. It runs the command |

## How a scan works

1. **Find pages.** The crawler follows links on the same site, respects `robots.txt` and skips redirects and repeated patterns.
2. **Check pages.** axe-core runs on each page, then the browser tests in `packages/server/src/checks`.
3. **Merge repeats.** Problems in a shared header, menu or footer become one entry.
4. **Build the report.** Results are matched to WCAG rules in `packages/server/src/standards`.

## Common changes

- **Improve a fix text:** edit `packages/server/src/standards/fix-guides.ts`. The website and all reports use it. Write short, plain sentences.
- **Add a browser test:** add it in `packages/server/src/checks`, list its rule in `DEEP_RULES`, and add a fix text. Add one test page with the problem and one without it in `packages/server/tests/fixtures/pages`.

Do not add ways around bot protection, and never submit forms on a scanned site.
