import { FormInput, Hand, Image, Keyboard, Layers, Type, ZoomIn } from 'lucide-react';

const CHECKS = [
  { icon: Keyboard, title: 'Keyboard', body: 'Can people reach every link, button and form without a mouse, and see where they are?' },
  { icon: Type, title: 'Text', body: 'Does the text stand out enough from its background to be read?' },
  { icon: Image, title: 'Images and buttons', body: 'Does each one have a name that a screen reader can say?' },
  { icon: FormInput, title: 'Forms', body: 'Does every field have a label, and can the browser fill in details such as name and email?' },
  { icon: ZoomIn, title: 'Zoom', body: 'Does the page still fit when someone enlarges it to 400%?' },
  { icon: Layers, title: 'Popups and banners', body: 'Do they cover the page or trap people who use a keyboard?' },
];

export function ChecksSection() {
  return (
    <section aria-labelledby="checks-heading" className="tiles">
      <div className="tile flex-[2_1_560px]">
        <h2 id="checks-heading" className="text-section-heading">What it checks</h2>
        <ul className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {CHECKS.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex gap-3">
              <span className="icon-disc bg-soft"><Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" /></span>
              <div className="min-w-0">
                <h3 className="text-[15px] font-bold">{title}</h3>
                <p className="mt-0.5 text-foreground-muted">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="tile tile-butter flex-[1_1_320px]">
        <span className="icon-disc bg-soft"><Hand className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" /></span>
        <h2 className="mt-4 text-section-heading">What it cannot check</h2>
        <p className="mt-2 text-foreground-muted">
          No tool can prove that a site is fully accessible. A person has to judge, for example, whether an image
          description is right or captions match the video.
        </p>
        <p className="mt-3 text-foreground-muted">
          Your report lists these checks too, with short instructions for each.
        </p>
      </div>
    </section>
  );
}
