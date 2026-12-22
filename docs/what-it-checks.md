# What AccessPulse checks

Every page goes through two sets of tests.

## 1. The page code

[axe-core](https://github.com/dequelabs/axe-core) checks the HTML against the WCAG version and level you chose: missing names, labels, languages and titles, weak text contrast, wrong ARIA and more.

## 2. The page in use

AccessPulse then uses the page in a real browser. You can turn these tests off with **Keyboard and zoom tests** on the website or `--no-deep-checks` on the command line.

| Test | What happens | WCAG |
|---|---|---|
| Keyboard | Presses Tab up to 80 times and checks that focus moves, is visible and never gets stuck | 2.1.1, 2.1.2, 2.4.3, 2.4.7, 3.2.1 |
| Popups | Notices a popup that covers the page or holds the keyboard. Tries Escape, then its close button, and goes on with the page behind it | 2.1.2, 2.4.3, 2.4.11 |
| Hidden focus | Checks whether a sticky header, banner or chat button covers the focused element | 2.4.11, 2.4.12 |
| Mouse-only controls | Finds clickable elements that the keyboard cannot reach | 2.1.1 |
| Skip link | Checks for a way past the menu | 2.4.1 |
| Zoom | Opens the page 320 px wide, which equals 400% zoom, and finds what makes it scroll sideways | 1.4.10 |
| Text spacing | Adds space between letters, words and lines, and finds text that gets cut off | 1.4.12 |
| Form details | Finds name, email, phone and address fields that the browser cannot fill in | 1.3.5 |
| Field borders | Measures the contrast of form field borders | 1.4.11 |
| Across pages | Compares titles, menus and help links between pages | 2.4.2, 2.4.5, 3.2.3, 3.2.6 |
| Reading order | Shows what a screen reader would probably read. This is a simulation and never counts as a result | 1.3.2 |

It never submits a form.

## What the results mean

Every rule of the WCAG version and level you chose gets one of these results:

| Result | Meaning |
|---|---|
| **Not met** | The scan found a problem |
| **Needs a closer look** | The scan noticed something that a person has to judge |
| **No problems found** | The checks ran and found nothing. Most checks cover only part of a rule |
| **Check by hand** | Software cannot test this rule. The report explains how to do it |
| **Does not apply** | The site has nothing that this rule is about, such as video |

The same problem in a header or footer that all pages share is listed once, with the pages it affects.

## The score

The score is 100 when the scan finds nothing. Each problem lowers it, serious ones more. It is an average over the pages. Use it to compare two scans of the same site. It is not a measure of compliance.

## The draft VPAT

A VPAT is a form in which a company states how accessible its product is. AccessPulse can fill in a draft in the VPAT 2.5 format. Rules that need a person stay "Not Evaluated", and a person has to review the draft before it is used.

The full list of rules is in [`wcag-criteria.ts`](../packages/server/src/standards/wcag-criteria.ts), and the fix texts are in [`fix-guides.ts`](../packages/server/src/standards/fix-guides.ts).
