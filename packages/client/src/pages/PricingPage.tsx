import { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { REPORT_PACKS, type ReportPack } from '../lib/view-as';

const FREE = [
  'Up to 10 pages',
  'The result for every WCAG criterion',
  'Every problem type and how often it appears',
  '3 findings shown in full',
];

const PAID = [
  'Every finding with its element, HTML and how to fix it',
  'Which pages each problem is on, shared headers and footers listed once',
  'Keyboard order, reading order and reflow for each page',
  'Downloads: issue report, draft VPAT, fix list and raw data',
];

const SELF_RUN = ['Runs on your own computer', 'Full results, up to 500 pages', 'Works on localhost and staging sites', 'Needs Node.js and a terminal'];

const STEPS = [
  { n: '01', title: 'Check for free', body: 'Scan up to 10 pages and see how many problems your site has.' },
  { n: '02', title: 'Get the full report', body: 'Pick the size that fits your site and pay once. There is no subscription.' },
  { n: '03', title: 'Fix and share', body: 'Open every finding, or download the report for your developers.' },
];

function Features({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {items.map(item => (
        <li key={item} className="flex items-start gap-2.5 text-[13.5px]">
          <Check className="mt-0.5 h-4 w-4 flex-shrink-0" strokeWidth={2} aria-hidden="true" />
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function PricingPage() {
  useDocumentTitle('Pricing');
  const { viewAs } = useAuth();
  const [params] = useSearchParams();
  const [pack, setPack] = useState<ReportPack>(REPORT_PACKS[0]);
  const scan = params.get('scan');
  const checkout = `/checkout?pages=${pack.pages}${scan ? `&scan=${encodeURIComponent(scan)}` : ''}`;

  return (
    <div className="flex flex-col gap-4">
      <section aria-labelledby="pricing-heading" className="tile">
        <p className="caps mb-2">Coming soon</p>
        <h1 id="pricing-heading" className="text-large-heading">Check for free. Pay once for the full report.</h1>
        <p className="mt-2 max-w-[72ch] text-foreground-muted">
          Nothing is on sale yet, and these prices are a plan that may change. Until then, every scan on this site gives you the full report for free.
        </p>
      </section>

      <div className="tiles">
        <section aria-labelledby="free-heading" className="tile flex flex-[1_1_280px] flex-col gap-5">
          <div>
            <h2 id="free-heading" className="text-section-heading">Free check</h2>
            <p className="mt-4 stat-num">$0</p>
            <p className="text-secondary text-foreground-muted">No account needed</p>
          </div>
          <Features items={FREE} />
          <Link to="/" className="btn btn-line mt-auto self-start">Start a free check</Link>
        </section>

        <section aria-labelledby="full-heading" className="tile-feature tile-accent flex flex-[1.6_1_400px] flex-col gap-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 id="full-heading" className="text-section-heading">Full report</h2>
              <p className="mt-4 hero-num" aria-live="polite">${pack.price}</p>
              <p className="mt-2 text-secondary">Planned price, paid once, for one website up to {pack.pages} pages</p>
            </div>
            <fieldset>
              <legend className="caps mb-2">Size of your site</legend>
              <div className="segmented">
                {REPORT_PACKS.map(option => (
                  <label key={option.pages}>
                    <input
                      type="radio"
                      name="pack"
                      className="sr-only"
                      checked={pack.pages === option.pages}
                      onChange={() => setPack(option)}
                    />
                    <span className="segmented-option">{option.pages} pages</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          <Features items={PAID} />
          {viewAs ? (
            <Link to={checkout} className="btn btn-dark mt-auto !h-[46px] self-start !px-[22px]">
              Try the test checkout
              <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </Link>
          ) : (
            <p className="mt-auto inline-flex h-[46px] items-center self-start rounded-full border border-control px-[22px] font-semibold">Coming soon</p>
          )}
        </section>

        <section aria-labelledby="self-heading" className="tile flex flex-[1_1_280px] flex-col gap-5">
          <div>
            <h2 id="self-heading" className="text-section-heading">Run it yourself</h2>
            <p className="mt-4 stat-num">$0</p>
            <p className="text-secondary text-foreground-muted">Open source, for developers</p>
          </div>
          <Features items={SELF_RUN} />
          <p className="mt-auto rounded-compact bg-soft px-3 py-2.5 font-code text-[13px] wrap-anywhere">npx accesspulse https://your-site.com</p>
        </section>
      </div>

      <section aria-labelledby="buy-steps-heading" className="tile">
        <h2 id="buy-steps-heading" className="mb-4 text-section-heading">How it works</h2>
        <ol className="tiles">
          {STEPS.map(step => (
            <li key={step.n} className="inset flex-[1_1_260px]">
              <span className="stat-num">{step.n}</span>
              <h3 className="mt-3 text-display-label">{step.title}</h3>
              <p className="mt-1 text-secondary text-foreground-muted">{step.body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-secondary text-foreground-muted">
          Automated tests find problems, but they cannot prove that a site meets WCAG. Every report lists what still needs a person.
        </p>
      </section>
    </div>
  );
}
