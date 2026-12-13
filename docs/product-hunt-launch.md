# AccessPulse — Product Hunt launch kit

## Name and tagline
- **Name:** AccessPulse
- **Tagline (60 chars max):** Accessibility scans that admit what they can't test
- **Alternates:** "The WCAG scanner that shows its work" · "Crawl your site, get an honest WCAG matrix"

## Short description (260 chars)
Crawl a whole site and test it against WCAG 2.0, 2.1 or 2.2 (A/AA/AAA). axe-core plus real keyboard, focus, reflow and text-spacing tests, smart deduplication, a criterion-by-criterion matrix and a draft VPAT. Free and open source.

## Maker's first comment (draft)
Hi Product Hunt! I build bar-admissions web apps for US states, and this year we had to prove WCAG conformance, not just "pass a scanner".

Our automated scans were green. Then a real audit found keyboard traps, focus rings removed by a CSS framework, a cookie banner covering the focused field, and every form field with autocomplete="off". None of that shows up in a typical scan.

So AccessPulse does what the auditor did, automatically where it can:
- presses Tab through every page and checks focus is visible and not covered
- re-renders at 320 px and with WCAG text spacing
- checks autocomplete purpose and form border contrast
- groups the shared header/footer problems so you fix them once
- and lists every success criterion as fails / needs review / no automated failures / manual / not applicable, with a manual test recipe for each

It will never tell you "100% compliant", because no tool can. It tells you what it tested.

Would love feedback, especially from people who write VPATs.

## Gallery (1270 x 760)
1. Hero: landing page with the scan form and the "86 criteria" accent tile (warm tile-board style)
2. Conformance overview: verdict, status ring, counts, checks that ran
3. Criteria grid by principle with a failing criterion open (evidence + how to test)
4. Pages & keyboard tab: Tab order with missing focus indicators in red, reading-order preview
5. Draft VPAT export (light, printable)
6. GitHub Action job summary with the conformance table

## Demo video (45 s)
1. 0–5 s: "This site scores 100/100 on a typical scanner."
2. 5–15 s: paste the URL, pick WCAG 2.1 AA, run.
3. 15–30 s: report opens; 7 criteria fail; click 2.4.7, show the Tab order with invisible focus.
4. 30–40 s: Export → Draft VPAT; scroll the Level A table showing "Not Evaluated" rows.
5. 40–45 s: "AccessPulse. Accessibility scans that admit what they can't test."

## Launch checklist
- [ ] Deploy server and client from this branch; run one scan on a known site end to end
- [ ] Replace the README screenshot (.github/screenshot.png) with gallery shot 1
- [ ] New og-image in the AccessPulse style (public/og-image.svg)
- [ ] Domain: wcag.thegridbase.com (canonical, keyword in the address); accesspulse.thegridbase.com redirects to it
- [ ] Add the card to the thegridbase.com portfolio
- [ ] Topics: Developer Tools, Accessibility, Open Source, Web App
- [ ] Schedule for 12:01 AM PT on a Tuesday–Thursday

## Pricing idea (post-launch)
- **Free:** 10 pages anonymous, 50 signed in, all checks, HTML export
- **Pro:** unlimited pages, scans behind sign-in, VPAT PDF, scheduled rescans, history diff
- **Team:** GitHub Action with private reports, local VoiceOver/NVDA runner, shared projects
