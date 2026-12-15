import { Check, Minus, X } from 'lucide-react';
import { ScanForm } from '../components/scan/ScanForm';
import { FeaturesSection } from '../components/features';
import { HeroPulse } from '../components/features/HeroPulse';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const STEPS = [
  { n: '01', title: 'Point it at a site', body: 'Any public URL, a preview deployment, or localhost when you self-host. Pick WCAG 2.0, 2.1 or 2.2 at level A, AA or AAA.' },
  { n: '02', title: 'It crawls and tests like an auditor', body: 'axe-core on every page, then a Tab walk, 320 px reflow, text spacing, autocomplete and contrast checks, plus cross-page consistency.' },
  { n: '03', title: 'Get an honest matrix', body: 'Each criterion is marked with the evidence behind it. Fix the failures, use the recipes for manual tests, export a draft VPAT.' },
];

const FAQ = [
  {
    q: 'Can an automated scan prove my site is WCAG compliant?',
    a: 'No, and no tool can. Many criteria (captions, meaningful alt text, error messages, timing) need a person. AccessPulse proves what it can, shows failures with evidence, and lists exactly which criteria still need manual testing, with a short recipe for each.',
  },
  {
    q: 'Which version and level should I pick?',
    a: 'US state and local governments must meet WCAG 2.1 AA under the ADA Title II rule. Section 508 still references 2.0 AA. 2.2 AA is the current W3C recommendation and a superset of 2.1 AA for most sites. AAA is rarely required for whole sites.',
  },
  {
    q: 'Do you submit forms or change anything on my site?',
    a: 'No. Scans only load pages and press Tab and Escape. Forms are never submitted, so error handling (3.3.1, 3.3.3) stays on the manual list.',
  },
  {
    q: 'Is the VPAT export a finished VPAT?',
    a: 'It is a draft built from automated evidence. Rows only say "Supports" where automation really decides the criterion; everything else is "Not Evaluated" until a qualified person tests it.',
  },
];

export function HomePage() {
  useDocumentTitle('WCAG & ADA Website Accessibility Checker (Free)');
  return (
    <div className="flex flex-col gap-4">
      <section aria-labelledby="hero-heading" className="tiles">
        <div className="tile-feature flex-[1_1_560px]">
          <p className="caps mb-4">Free · WCAG 2.0 · 2.1 · 2.2 · A · AA · AAA</p>
          <h1 id="hero-heading" className="max-w-[24ch] text-large-heading">
            WCAG &amp; ADA accessibility checker for your whole website
          </h1>
          <p className="mt-3 max-w-[60ch] text-foreground-muted">
            Accessibility scans that admit what they can&rsquo;t test. Crawl every page, run axe-core plus real keyboard,
            focus, reflow and text-spacing tests, and get a criterion-by-criterion WCAG report you can defend.
          </p>
          <div className="mt-6">
            <ScanForm />
          </div>
        </div>

        <div className="flex flex-[1_1_340px] flex-col gap-4">
          <div className="tile tile-accent flex flex-1 flex-col">
            {/* Sticky below the app bar, so the block stays in view when the advanced options make the form tall. */}
            <div className="sticky top-[5.5rem] flex flex-col gap-6">
              <p className="caps">Every criterion accounted for</p>
              <div>
                <p className="hero-num" aria-hidden="true">86</p>
                <p className="mt-3 max-w-[30ch] text-display-label font-heading">
                  <span className="sr-only">86 </span>WCAG 2.2 success criteria, each with a status, its evidence and a manual test recipe.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="board-heading" className="tile">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="board-heading" className="text-section-heading">What a report looks like</h2>
          <p className="text-meta text-foreground-muted">Illustrative example · acme-bar.org · WCAG 2.2 AA · 55 criteria</p>
        </div>
        <HeroPulse />
      </section>

      <section aria-labelledby="compare-heading" className="tiles">
        <h2 id="compare-heading" className="sr-only">How AccessPulse differs from a typical scanner</h2>
        <div className="tile flex-[1_1_420px]">
          <p className="caps">Typical scanner · illustrative example</p>
          <div className="mt-4 flex items-end gap-3">
            <span className="stat-num">100</span>
            <span className="pb-1 text-foreground-muted">/ 100 · “Compliant”</span>
          </div>
          <ul className="mt-5 flex flex-col gap-2">
            <li className="row-compact"><Check className="h-4 w-4 flex-shrink-0 text-dot-ok" strokeWidth={1.8} aria-hidden="true" /><span className="text-[13.5px] font-semibold">Home and register pages scanned</span></li>
            <li className="row-compact"><Minus className="h-4 w-4 flex-shrink-0 text-foreground-muted" strokeWidth={1.8} aria-hidden="true" /><span className="text-[13.5px] font-semibold">Never pressed Tab</span></li>
            <li className="row-compact"><Minus className="h-4 w-4 flex-shrink-0 text-foreground-muted" strokeWidth={1.8} aria-hidden="true" /><span className="text-[13.5px] font-semibold">autocomplete=&quot;off&quot; counted as valid</span></li>
            <li className="row-compact"><Minus className="h-4 w-4 flex-shrink-0 text-foreground-muted" strokeWidth={1.8} aria-hidden="true" /><span className="text-[13.5px] font-semibold">Silent about what it cannot see</span></li>
          </ul>
        </div>
        <div className="tile-feature tile-inverse flex-[1_1_420px]">
          <p className="caps kicker">AccessPulse, same site · illustrative example</p>
          <div className="mt-4 flex flex-wrap gap-x-8 gap-y-4">
            <div><span className="stat-num">7</span><p className="text-meta font-semibold text-foreground-muted">criteria fail</p></div>
            <div><span className="stat-num">4</span><p className="text-meta font-semibold text-foreground-muted">need review</p></div>
            <div><span className="stat-num">29</span><p className="text-meta font-semibold text-foreground-muted">manual tests</p></div>
          </div>
          <ul className="mt-5 flex flex-col gap-2">
            <li className="row-compact"><X className="h-4 w-4 flex-shrink-0" strokeWidth={1.8} aria-hidden="true" /><span className="text-[13.5px] font-semibold">Focus ring removed on 38 links (2.4.7)</span></li>
            <li className="row-compact"><X className="h-4 w-4 flex-shrink-0" strokeWidth={1.8} aria-hidden="true" /><span className="text-[13.5px] font-semibold">Cookie banner hides the focused field (2.4.11)</span></li>
            <li className="row-compact"><X className="h-4 w-4 flex-shrink-0" strokeWidth={1.8} aria-hidden="true" /><span className="text-[13.5px] font-semibold">Form borders at 1.5:1 (1.4.11)</span></li>
            <li className="row-compact"><Check className="h-4 w-4 flex-shrink-0" strokeWidth={1.8} aria-hidden="true" /><span className="text-[13.5px] font-semibold">A recipe for every manual check</span></li>
          </ul>
        </div>
      </section>

      <FeaturesSection />

      <section aria-labelledby="how-heading" className="tile">
        <h2 id="how-heading" className="mb-4 text-section-heading">Three steps, no setup</h2>
        <ol className="tiles">
          {STEPS.map(step => (
            <li key={step.n} className="inset flex-[1_1_260px]">
              <span className="stat-num">{step.n}</span>
              <h3 className="mt-3 text-display-label">{step.title}</h3>
              <p className="mt-1 text-secondary text-foreground-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="faq-heading" className="tile">
        <h2 id="faq-heading" className="mb-4 text-section-heading">Honest answers</h2>
        <div className="flex flex-col gap-2">
          {FAQ.map(item => (
            <details key={item.q} className="group rounded-row bg-soft">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-row px-4 py-3 row-title [&::-webkit-details-marker]:hidden">
                <span className="min-w-0">{item.q}</span>
                <span className="text-lg leading-none text-foreground-muted group-open:hidden" aria-hidden="true">+</span>
                <span className="hidden text-lg leading-none text-foreground-muted group-open:inline" aria-hidden="true">−</span>
              </summary>
              <p className="px-4 pb-4 text-secondary text-foreground-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
