# accesspulse

Find accessibility problems on a website and see how to fix them, from your terminal.

```bash
npx accesspulse https://your-site.com
```

You need Node.js 20.9 or newer. The first run downloads a browser (about 100 MB).

It opens each page in a real browser, checks it against [WCAG](https://www.w3.org/WAI/standards-guidelines/wcag/) and writes a report. Open `accesspulse-report/report.html` to see each problem, where it is and how to fix it.

It runs on your computer, so `localhost` and staging sites work, and nothing about your site is sent to us. It never submits a form.

```
Site          https://your-site.com/
Standard      WCAG 2.1 Level AA
Pages tested  12
Score         62 out of 100
Problems      9 places to fix (critical 1, serious 4, moderate 3, minor 1)
WCAG rules    3 not met, 2 need a closer look, 22 to check by hand, 17 with no problems found, 6 do not apply
Not met       1.1.1 Non-text Content; 1.4.3 Contrast (Minimum); 4.1.2 Name, Role, Value

Reports
  accesspulse-report/report.html
  accesspulse-report/report.json

Open accesspulse-report/report.html in your browser to see each problem and how to fix it.
```

## Options

| Option | Default | What it does |
|---|---|---|
| `--max-pages <n>` | `50` | How many pages to check, 1 to 500 |
| `--max-depth <n>` | `3` | How many links away from the first page to go, 1 to 10 |
| `--exclude <pattern>` | | Skip matching addresses (`*` matches anything). You can use it more than once |
| `--wcag <version>` | `2.1` | `2.0`, `2.1` or `2.2` |
| `--level <level>` | `AA` | `A`, `AA` or `AAA` |
| `--no-deep-checks` | | Skip the keyboard and zoom tests. Faster, but finds less |
| `--concurrency <n>` | `3` | Pages checked at the same time, 1 to 5 |
| `--ignore-robots` | | Also check pages that `robots.txt` excludes |
| `--out <dir>` | `accesspulse-report` | Folder for the reports |
| `--format <list>` | `html,json` | Any of `html`, `pdf`, `json`, `md` (a fix list for developers and AI assistants) and `vpat` (a draft VPAT) |
| `--quiet`, `--verbose` | | Print less or more |

## In CI

Add a condition, and the command fails when it is not met:

| Option | Fails when |
|---|---|
| `--fail-on-critical` | there is a critical problem |
| `--fail-on-criteria` | any WCAG rule is not met |
| `--threshold <score>` | the score is below this number |

```yaml
- run: npm start &        # your app
- run: npx --yes wait-on http://localhost:3000
- run: npx accesspulse http://localhost:3000 --fail-on-critical
```

Exit codes: `0` passed, `1` a condition was not met, `2` the scan could not run, `130` cancelled. On GitHub, the [AccessPulse Action](https://github.com/thegridbase-ai/wcag-crawler/blob/main/docs/github-action.md) also adds a summary to the run.

## What it cannot do

A scan finds problems; it cannot prove that a site is accessible. The report lists the rules that a person still has to check. AccessPulse does not certify compliance with WCAG, the ADA, Section 508 or the European Accessibility Act, and it is not legal advice.

MIT licensed. [Website](https://wcag.thegridbase.com) · [Source code](https://github.com/thegridbase-ai/wcag-crawler)
