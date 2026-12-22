import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ChecksSection } from './ChecksSection';

describe('ChecksSection accessibility claims', () => {
  it('says what a scan cannot prove and never claims compliance', () => {
    const markup = renderToStaticMarkup(<ChecksSection />);

    expect(markup).not.toMatch(/full\s+WCAG[^<]*compliance/i);
    expect(markup).toContain('No tool can prove that a site is fully accessible');
  });
});
