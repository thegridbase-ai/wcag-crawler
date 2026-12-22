import { Search } from 'lucide-react';

/** One finding as the report explains it, so visitors see what they get before they scan. */
export function ExampleFinding() {
  return (
    <section aria-labelledby="example-heading" className="sm:sticky sm:top-[7rem]">
      <p className="caps">Example of a result</p>
      <h2 id="example-heading" className="mt-4 text-large-heading">Button has no name</h2>
      <p className="mt-2 text-[15px]">
        This button shows only an icon. People who use a screen reader cannot tell what it does.
      </p>

      <ul className="mt-6 flex flex-col gap-2">
        <li className="flex items-center gap-4 rounded-inset bg-soft px-4 py-3">
          <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-ink text-white" aria-hidden="true">
            <Search className="h-5 w-5" strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <p className="text-meta font-semibold">What they hear now</p>
            <p className="font-heading text-display-label">“Button”</p>
          </div>
        </li>
        <li className="flex items-center gap-4 rounded-inset bg-white px-4 py-3">
          <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-ink text-white" aria-hidden="true">
            <Search className="h-5 w-5" strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <p className="text-meta font-semibold">What they hear after the fix</p>
            <p className="font-heading text-display-label">“Search, button”</p>
          </div>
        </li>
      </ul>

      <div className="mt-6">
        <h3 className="text-[15px] font-bold">How to fix it</h3>
        <p className="mt-1 text-[15px]">Add a label that says what the button does.</p>
        <code className="mt-3 block rounded-inset bg-ink px-4 py-3 font-code text-[13.5px] text-white wrap-anywhere">
          &lt;button aria-label=&quot;Search&quot;&gt;
        </code>
      </div>
    </section>
  );
}
