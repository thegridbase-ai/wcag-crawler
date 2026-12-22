# GitHub Action

The Action runs AccessPulse on your GitHub runner. It can test a public website or the app that the same job has just started.

## Example

```yaml
name: Accessibility
on: [pull_request]

jobs:
  accessibility:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - run: npm ci && npm run build
      - run: npm start &                              # your app, here on port 3000
      - run: npx --yes wait-on http://localhost:3000
      - uses: thegridbase-ai/wcag-crawler@main
        with:
          url: 'http://localhost:3000'
          fail-on-critical: true
```

You get:

- a summary on the run page
- a note on the run for each WCAG rule that is not met
- the full report as a downloadable file

Without a `fail-on-…` or `threshold` setting, the Action only reports and never stops your build.

The first run installs the scanner and a browser, which takes about a minute.

## Settings

| Name | Default | What it does |
|---|---|---|
| `url` | required | The address to check |
| `fail-on-critical` | `false` | Fail if there is a critical problem |
| `fail-on-criteria` | `false` | Fail if any WCAG rule is not met |
| `threshold` | `0` | Fail if the score is below this number (0 to 100) |
| `wcag-version` | `2.1` | `2.0`, `2.1` or `2.2` |
| `wcag-level` | `AA` | `A`, `AA` or `AAA` |
| `max-pages` | `50` | How many pages to check |
| `max-depth` | `3` | How many links away from the first page to go |
| `deep-checks` | `true` | Run the keyboard and zoom tests |
| `report-dir` | `accesspulse-report` | Folder for the reports |
| `report-formats` | `html,json,md` | Any of `html`, `json`, `md`, `vpat`, `pdf` |
| `upload-report` | `true` | Attach the reports to the run |
| `artifact-name` | `accesspulse-report` | Name of the attached file. Use a different one for each scan in the same workflow |
| `mode` | `local` | `hosted` sends a public address to the AccessPulse server instead of scanning on the runner |
| `api-url` | our server | For `hosted`: the address of your own server |

## Values for later steps

`score`, `total-issues`, `critical-count`, `serious-count`, `moderate-count`, `minor-count`, `failing-criteria`, `manual-criteria` and `report-dir`.

## Other CI systems

Use the command line tool. It ends with exit code `1` when a condition you set is not met:

```bash
npx accesspulse http://localhost:3000 --fail-on-critical
```
