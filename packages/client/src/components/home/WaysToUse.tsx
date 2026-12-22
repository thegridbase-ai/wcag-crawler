import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { SOURCE_URL } from '../../lib/constants';

const COMMAND = 'npx accesspulse https://your-site.com';

export function WaysToUse() {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(COMMAND);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section aria-labelledby="ways-heading" className="tiles">
      <div className="tile tile-inverse flex-[2_1_520px]">
        <h2 id="ways-heading" className="text-section-heading">Run it on your own computer</h2>
        <p className="mt-2 max-w-[60ch] text-foreground-muted">
          One command, up to 500 pages. It also works for a site that is not online yet. You need Node.js 20 or newer.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <code className="min-w-0 flex-[1_1_260px] rounded-inset bg-soft px-4 py-3 font-code text-[14px] wrap-anywhere">{COMMAND}</code>
          <button type="button" onClick={copy} className="btn btn-accent">
            {copied ? <Check className="h-4 w-4" strokeWidth={2} aria-hidden="true" /> : <Copy className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <span className="sr-only" role="status">{copied ? 'Command copied' : ''}</span>
        </div>
      </div>

      {SOURCE_URL && (
        <div className="tile flex flex-[1_1_320px] flex-col items-start">
          <h2 className="text-section-heading">Open source</h2>
          <p className="mb-4 mt-2 text-foreground-muted">
            Read the code, run your own copy, or add the check to your GitHub project so that new problems are caught early.
          </p>
          <a href={SOURCE_URL} className="btn btn-line mt-auto">View on GitHub</a>
        </div>
      )}
    </section>
  );
}
