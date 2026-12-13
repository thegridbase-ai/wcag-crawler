import { Keyboard, Layers, Grid3x3, FileCheck2, Smartphone, Ear, Workflow, Type } from 'lucide-react';
import type { ReactNode } from 'react';

interface Feature {
  icon: ReactNode;
  title: string;
  body: string;
  tag: string;
  className?: string;
  visual?: ReactNode;
}

const TAB_STOPS = ['Skip link', 'Home', 'Services', 'Apply', 'Email', 'Phone', 'Submit'];

const features: Feature[] = [
  {
    icon: <Keyboard className="h-5 w-5" aria-hidden="true" />,
    title: 'A real keyboard walk on every page',
    body: 'We press Tab like a keyboard user does: unreachable controls, keyboard traps, focus that never shows, and focus hidden under sticky banners. axe-core never presses a key.',
    tag: '2.1.1 · 2.1.2 · 2.4.7 · 2.4.11',
    className: 'lg:col-span-2',
    visual: (
      <ol className="mt-5 flex flex-wrap gap-1.5" aria-label="Example Tab order">
        {TAB_STOPS.map((stop, i) => (
          <li
            key={stop}
            className={`rounded-lg border px-2.5 py-1 font-code text-xs ${
              i === 4 ? 'border-status-fail/70 bg-status-fail/15 text-foreground' : 'border-white/10 bg-white/5 text-foreground-muted'
            }`}
          >
            <span className="mr-1 text-foreground-muted">{i + 1}</span>
            {stop}
            {i === 4 && <span className="sr-only"> (no visible focus)</span>}
          </li>
        ))}
      </ol>
    ),
  },
  {
    icon: <Grid3x3 className="h-5 w-5" aria-hidden="true" />,
    title: 'Criterion-by-criterion matrix',
    body: 'Every success criterion of your chosen version and level, marked fails, needs review, no automated failures, manual or not applicable. Nothing is quietly skipped.',
    tag: 'WCAG 2.0 · 2.1 · 2.2 · A · AA · AAA',
  },
  {
    icon: <Layers className="h-5 w-5" aria-hidden="true" />,
    title: 'Fix it once, not 50 times',
    body: 'Region fingerprints spot the shared header, nav and footer. A broken menu button is one finding with a page list, not fifty duplicates.',
    tag: 'Smart deduplication',
  },
  {
    icon: <Smartphone className="h-5 w-5" aria-hidden="true" />,
    title: 'Reflow at 320 px',
    body: 'Each page is re-rendered at 400% zoom width. We point at the exact element that forces sideways scrolling, and leave real tables and maps for review.',
    tag: '1.4.10',
  },
  {
    icon: <Type className="h-5 w-5" aria-hidden="true" />,
    title: 'Text spacing, autocomplete, field contrast',
    body: 'Spacing overrides that cut text off, personal-data fields without autocomplete (off is valid HTML but fails 1.3.5), and form borders too faint to find.',
    tag: '1.3.5 · 1.4.11 · 1.4.12',
  },
  {
    icon: <Ear className="h-5 w-5" aria-hidden="true" />,
    title: 'Reading order preview',
    body: 'A simulated screen reader pass shows what users would hear, in order. Labelled as a simulation: it guides your manual VoiceOver or NVDA test, never replaces it.',
    tag: 'Guidepup Virtual Screen Reader',
  },
  {
    icon: <FileCheck2 className="h-5 w-5" aria-hidden="true" />,
    title: 'Draft VPAT in one click',
    body: 'Export a VPAT 2.5 style conformance report. Automated evidence alone never becomes "Supports": untested rows stay "Not Evaluated" until a person checks them.',
    tag: 'ACR draft · HTML · PDF',
  },
  {
    icon: <Workflow className="h-5 w-5" aria-hidden="true" />,
    title: 'In your pipeline',
    body: 'Point the GitHub Action at a preview deployment of any repo. Fail the build on a score threshold or on critical issues.',
    tag: 'GitHub Action · JSON export',
  },
];

export function FeaturesSection() {
  return (
    <section aria-labelledby="features-heading" className="py-20">
      <div className="mx-auto mb-12 max-w-2xl text-center">
        <p className="eyebrow mb-4">What it tests</p>
        <h2 id="features-heading" className="text-3xl font-bold sm:text-4xl">
          Automated axe-core checks, <span className="text-gradient">plus the tests axe skips</span>
        </h2>
        <p className="mt-4 text-foreground-muted">
          axe-core catches roughly a third of WCAG problems. AccessPulse adds the browser-driven tests an auditor would run
          by hand, then tells you plainly what is left for a person.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((feature) => (
          <article key={feature.title} className={`feature-card ${feature.className ?? ''}`}>
            <div className="mb-4 flex items-center justify-between gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-gradient-to-br from-accent/30 to-cyan/20 text-foreground">
                {feature.icon}
              </span>
              <span className="truncate font-code text-[11px] text-foreground-muted">{feature.tag}</span>
            </div>
            <h3 className="text-lg font-bold">{feature.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-foreground-muted">{feature.body}</p>
            {feature.visual}
          </article>
        ))}
      </div>
    </section>
  );
}
