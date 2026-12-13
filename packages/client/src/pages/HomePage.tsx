import { Check, X, Minus } from 'lucide-react';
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
  useDocumentTitle('WCAG 2.0, 2.1 & 2.2 conformance scanner');
  return (
    <div>
      <section className="relative grid items-center gap-12 pb-10 pt-6 lg:grid-cols-[1.05fr_1fr] lg:gap-10" aria-labelledby="hero-heading">
        <div className="absolute inset-x-0 -top-28 -z-10 h-[620px] bg-grid [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]" aria-hidden="true" />
        <div className="animate-rise">
          <p className="eyebrow mb-6">
            <span className="h-1.5 w-1.5 rounded-full bg-lime" aria-hidden="true" />
            WCAG 2.0 · 2.1 · 2.2 &nbsp;/&nbsp; A · AA · AAA
          </p>
          <h1 id="hero-heading" className="text-[2.6rem] font-extrabold leading-[1.02] sm:text-6xl lg:text-[4.1rem]">
            Accessibility scans that{' '}
            <span className="text-gradient-animated">admit what they can&rsquo;t&nbsp;test.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-foreground-muted">
            Crawl a whole site, run axe-core plus real keyboard, focus, reflow and text-spacing tests, and get a
            criterion-by-criterion WCAG report you can actually defend.
          </p>
          <div className="mt-8">
            <ScanForm />
          </div>
        </div>
        <div className="animate-rise [animation-delay:150ms] lg:pl-4">
          <HeroPulse />
        </div>
      </section>

      <section aria-labelledby="compare-heading" className="py-16">
        <h2 id="compare-heading" className="sr-only">How AccessPulse differs from a typical scanner</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-3xl border border-border bg-surface/60 p-7">
            <p className="font-code text-xs uppercase tracking-[0.14em] text-foreground-muted">Typical scanner <span className="normal-case tracking-normal">(illustrative example)</span></p>
            <div className="mt-5 flex items-end gap-4">
              <span className="font-heading text-7xl font-extrabold text-foreground">100</span>
              <span className="mb-3 text-foreground-muted">/ 100 · “Compliant”</span>
            </div>
            <ul className="mt-6 space-y-2.5 text-sm text-foreground-muted">
              <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-status-pass" aria-hidden="true" />Home and register pages scanned</li>
              <li className="flex gap-2"><Minus className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />Never pressed Tab</li>
              <li className="flex gap-2"><Minus className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />autocomplete=&quot;off&quot; counted as valid</li>
              <li className="flex gap-2"><Minus className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />Silent about the 60% it cannot see</li>
            </ul>
          </div>
          <div className="relative overflow-hidden rounded-3xl border border-lime/40 bg-surface/80 p-7 shadow-glow">
            <p className="font-code text-xs uppercase tracking-[0.14em] text-lime">AccessPulse, same site <span className="normal-case tracking-normal text-foreground-muted">(illustrative example)</span></p>
            <div className="mt-5 grid grid-cols-3 gap-3">
              <div><span className="font-heading text-5xl font-extrabold text-status-fail">7</span><p className="text-sm text-foreground-muted">criteria fail</p></div>
              <div><span className="font-heading text-5xl font-extrabold text-status-review">4</span><p className="text-sm text-foreground-muted">need review</p></div>
              <div><span className="font-heading text-5xl font-extrabold text-status-manual">29</span><p className="text-sm text-foreground-muted">manual tests</p></div>
            </div>
            <ul className="mt-6 space-y-2.5 text-sm">
              <li className="flex gap-2"><X className="mt-0.5 h-4 w-4 flex-shrink-0 text-status-fail" aria-hidden="true" />Focus ring removed on 38 links (2.4.7)</li>
              <li className="flex gap-2"><X className="mt-0.5 h-4 w-4 flex-shrink-0 text-status-fail" aria-hidden="true" />Cookie banner hides focused field (2.4.11)</li>
              <li className="flex gap-2"><X className="mt-0.5 h-4 w-4 flex-shrink-0 text-status-fail" aria-hidden="true" />Form borders at 1.5:1 (1.4.11)</li>
              <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-status-pass" aria-hidden="true" />A recipe for every manual check</li>
            </ul>
          </div>
        </div>
      </section>

      <FeaturesSection />

      <section aria-labelledby="how-heading" className="py-16">
        <h2 id="how-heading" className="mb-10 text-center text-3xl font-bold sm:text-4xl">Three steps, no setup</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map(step => (
            <li key={step.n} className="rounded-3xl border border-border bg-surface/60 p-6">
              <span className="font-code text-sm text-lime">{step.n}</span>
              <h3 className="mt-3 text-xl font-bold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-foreground-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="faq-heading" className="mx-auto max-w-3xl py-16">
        <h2 id="faq-heading" className="mb-8 text-center text-3xl font-bold sm:text-4xl">Honest answers</h2>
        <div className="space-y-3">
          {FAQ.map(item => (
            <details key={item.q} className="group rounded-2xl border border-border bg-surface/60 p-5 open:border-foreground-muted/40">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                {item.q}
                <span className="text-xl text-foreground-muted transition-transform group-open:rotate-45" aria-hidden="true">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-foreground-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
