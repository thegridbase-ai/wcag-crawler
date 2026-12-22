<div align="center">

<img src="packages/client/public/favicon.svg" alt="" width="64" height="64" />

# AccessPulse

**Find accessibility problems on your website and see how to fix them.**

Free and open source.

[**Try it in your browser**](https://wcag.thegridbase.com) · [Run it on your computer](#on-your-computer) · [Add it to GitHub](#in-github-actions)

[![npm version](https://img.shields.io/npm/v/accesspulse?label=npm&color=111111)](https://www.npmjs.com/package/accesspulse)
[![License: MIT](https://img.shields.io/badge/license-MIT-111111)](LICENSE)

</div>

![AccessPulse home page. It has one field for a website address, a Check my site button, and an example result: a button with no name, and how to fix it.](docs/screenshots/home.png)

## What it does

You give it a website address. AccessPulse opens your pages in a real browser, looks for things that get in the way of people with disabilities, and gives you a list of fixes.

For each problem you see:

- **what is wrong**, in plain words
- **where it is**: the page and the piece of code
- **how to fix it**, with an example

It checks your pages against [WCAG](https://www.w3.org/WAI/standards-guidelines/wcag/), the international accessibility standard that most laws refer to.

## How to use it

### In your browser

1. Open **[wcag.thegridbase.com](https://wcag.thegridbase.com)**.
2. Enter your website address and press **Check my site**.
3. Read the report, or download it as HTML or PDF.

You can check 10 pages without an account, or 50 after you sign in with Google.

### On your computer

You need [Node.js](https://nodejs.org) 20.9 or newer. Run this in a terminal:

```bash
npx accesspulse https://your-site.com
```

The first run downloads a browser (about 100 MB). When the scan ends, open `accesspulse-report/report.html`.

It can check up to 500 pages, and sites that are not online yet, such as `http://localhost:3000`. Nothing about your site is sent to us. [All options](packages/cli/README.md)

### In GitHub Actions

Check every pull request, so new problems are caught before they go live:

```yaml
- uses: thegridbase-ai/wcag-crawler@main
  with:
    url: 'http://localhost:3000'
    fail-on-critical: true
```

[Full example and settings](docs/github-action.md)

## What the report looks like

![A report page. It lists problems by severity. The first one, Image has no text alternative, shows how to fix it and where it is.](docs/screenshots/report.png)

## What it checks

| Area | What it looks at |
|---|---|
| **Keyboard** | Can people reach every link, button and form without a mouse, and see where they are? |
| **Text** | Does the text stand out enough from its background? |
| **Images and buttons** | Does each one have a name that a screen reader can say? |
| **Forms** | Does every field have a label? |
| **Zoom** | Does the page still fit when someone enlarges it to 400%? |
| **Popups** | Do they cover the page or trap people who use a keyboard? |

It uses [axe-core](https://github.com/dequelabs/axe-core) for the page code and adds its own tests in a real browser. [Every check in detail](docs/what-it-checks.md)

It never submits a form or changes anything on your site.

## What it cannot do

No tool can prove that a website is fully accessible. A person has to judge, for example, whether an image description is right or whether captions match the video. The report lists these checks too, with short instructions for each.

AccessPulse does not certify compliance with WCAG, the ADA, Section 508 or the European Accessibility Act, and it is not legal advice.

## Run your own copy

The website and its server are in this repository too. See [Run your own copy](docs/self-hosting.md).

## Help make it better

Found a wrong result or a confusing message? [Open an issue](https://github.com/thegridbase-ai/wcag-crawler/issues). To change the code, start with [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). Made by [TheGridBase](https://thegridbase.com).
