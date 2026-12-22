import { ChecksSection } from '../components/home/ChecksSection';
import { ExampleFinding } from '../components/home/ExampleFinding';
import { WaysToUse } from '../components/home/WaysToUse';
import { ScanForm } from '../components/scan/ScanForm';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { SOURCE_URL } from '../lib/constants';

const STEPS = [
  { title: 'Enter your address', body: 'Any public website works. You do not need an account.' },
  { title: 'We test your pages', body: 'AccessPulse follows your links, opens each page in a real browser and tests it. This takes a few minutes.' },
  { title: 'Get your list of fixes', body: 'For each problem you see where it is, how serious it is and how to fix it. Download the list to keep or share it.' },
];

const FAQ = [
  {
    q: 'Is it free?',
    a: `Yes. You can check 10 pages without an account, or 50 pages after you sign in with Google.${SOURCE_URL ? ' AccessPulse is open source under the MIT license.' : ''}`,
  },
  {
    q: 'Does it change anything on my website?',
    a: 'No. It opens your pages, presses keys such as Tab and Escape, and closes popups that cover the page. It never submits a form.',
  },
  {
    q: 'If it finds nothing, is my site compliant?',
    a: 'Not necessarily. Software finds only part of the problems. The report shows what still needs a person, and how to test it.',
  },
  {
    q: 'What is WCAG, and which version do I need?',
    a: 'WCAG is the international standard for accessible websites. If you are not sure, keep the default, WCAG 2.1 level AA. It is the version the US rule for state and local governments (ADA Title II) asks for. You can choose another version under Options.',
  },
  {
    q: 'Can it help me fill in a VPAT?',
    a: 'Yes. A VPAT is a form in which a company states how accessible its product is. You can download a draft with the results filled in. A person must finish the parts that software cannot test.',
  },
];

export function HomePage() {
  useDocumentTitle('WCAG & ADA Website Accessibility Checker (Free)');
  return (
    <div className="flex flex-col gap-4">
      <section aria-labelledby="hero-heading" className="tiles">
        <div className="tile-feature flex flex-[1_1_560px] flex-col justify-center">
          <p className="caps mb-4">{SOURCE_URL ? 'Free and open source' : 'Free'}</p>
          <h1 id="hero-heading" className="max-w-[18ch] font-heading text-[34px] font-bold leading-[1.08] tracking-[-0.02em] sm:text-[48px]">
            Find and fix accessibility problems on your website
          </h1>
          <p className="mt-4 max-w-[52ch] text-[17px] leading-relaxed text-foreground-muted">
            AccessPulse opens your pages in a real browser, finds what gets in the way of people with disabilities, and
            shows you how to fix it.
          </p>
          <div className="mt-7">
            <ScanForm />
          </div>
        </div>
        <div className="tile tile-accent flex-[1_1_340px]">
          <ExampleFinding />
        </div>
      </section>

      <section aria-labelledby="how-heading" className="tile">
        <h2 id="how-heading" className="mb-4 text-section-heading">How it works</h2>
        <ol className="tiles">
          {STEPS.map((step, index) => (
            <li key={step.title} className="inset flex-[1_1_260px]">
              <span className="stat-num" aria-hidden="true">{index + 1}</span>
              <h3 className="mt-3 text-display-label">{step.title}</h3>
              <p className="mt-1 text-foreground-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <ChecksSection />
      <WaysToUse />

      <section aria-labelledby="faq-heading" className="tile">
        <h2 id="faq-heading" className="mb-4 text-section-heading">Questions</h2>
        <div className="flex flex-col gap-2">
          {FAQ.map(item => (
            <details key={item.q} className="group rounded-row bg-soft">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-row px-4 py-3 row-title [&::-webkit-details-marker]:hidden">
                <span className="min-w-0">{item.q}</span>
                <span className="text-lg leading-none text-foreground-muted group-open:hidden" aria-hidden="true">+</span>
                <span className="hidden text-lg leading-none text-foreground-muted group-open:inline" aria-hidden="true">−</span>
              </summary>
              <p className="max-w-[80ch] px-4 pb-4 text-foreground-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
