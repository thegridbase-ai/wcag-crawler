# accesspulse

Crawl a website and test every page against WCAG 2.0, 2.1 or 2.2 (A, AA, AAA) from your terminal or CI. axe-core plus real keyboard, focus, reflow and text-spacing tests, shared-component deduplication, and a criterion-by-criterion report.

It runs on your machine, so `localhost`, preview and staging URLs work.

```bash
npx playwright install chromium   # once, if Playwright's Chromium is not installed yet
npx accesspulse https://example.com
```

Example output:

```
Site          https://example.com/
Standard      WCAG 2.1 Level AA
Pages tested  12
Score         62/100
Issues        9 after deduplication, 31 occurrences (critical 3, serious 12, moderate 10, minor 6)
Criteria      fail 3, needs review 2, manual 22, no automated failures 17, not applicable 6
Verdict       Does not conform to WCAG 2.1 Level AA: 3 success criteria have failures found by automated checks.
Failing       1.1.1 Non-text Content; 1.4.3 Contrast (Minimum); 4.1.2 Name, Role, Value

Reports
  accesspulse-report/report.html
  accesspulse-report/report.json
```

## Options

| Option | Default | |
|---|---|---|
| `--wcag <version>` | `2.1` | `2.0`, `2.1` or `2.2` |
| `--level <level>` | `AA` | `A`, `AA` or `AAA` |
| `--max-pages <n>` | `50` | Pages to test, 1-500 |
| `--max-depth <n>` | `3` | Link depth from the start URL, 1-10 |
| `--concurrency <n>` | `3` | Pages tested in parallel, 1-5 |
| `--exclude <pattern>` | | Skip matching URLs (`*` is a wildcard); repeatable |
| `--ignore-robots` | | Crawl paths that robots.txt disallows (local addresses are never limited) |
| `--no-deep-checks` | | axe-core only, no keyboard, focus and reflow tests |
| `--out <dir>` | `accesspulse-report` | Output directory |
| `--format <list>` | `html,json` | Any of `html`, `json`, `md` (fix list for a coding agent), `vpat` (draft ACR), `pdf` |
| `--threshold <score>` | `0` | Exit 1 if the score is below this |
| `--fail-on-critical` | | Exit 1 if any critical issue is found |
| `--fail-on-criteria` | | Exit 1 if any success criterion fails automated checks |
| `--quiet` / `--verbose` | | Only the summary / also internal logs |

Exit codes: `0` passed, `1` a failure condition was met, `2` the scan could not run, `130` cancelled.

## In CI

```yaml
- run: npx playwright install --with-deps chromium
- run: npm start &                # or any server your job starts
- run: npx --yes wait-on http://localhost:3000
- run: npx accesspulse http://localhost:3000 --fail-on-criteria --format html,json,md
- uses: actions/upload-artifact@v7
  if: always()
  with:
    name: accessibility-report
    path: accesspulse-report
```

## What it can't tell you

Automated checks can show that something fails. They can't prove that a site conforms. Every criterion is marked as failing, needing review, manual, or passing automated checks only, and the VPAT export is a draft. AccessPulse does not certify WCAG, ADA, Section 508 or European Accessibility Act compliance, and it is not legal advice.

Source, web app and GitHub Action: [github.com/thegridbase-ai/wcag-crawler](https://github.com/thegridbase-ai/wcag-crawler). MIT licensed.
