import type { Config } from 'tailwindcss';

/**
 * Tile-board visual language. Every colour is a CSS custom property (an RGB
 * triplet on :root in index.css) so tile variants can redefine tokens locally
 * and the components inside adapt on their own.
 */
const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Base
        canvas: token('canvas'),
        tile: token('tile'),
        soft: token('soft'),
        hover: token('hover'),
        ink: token('ink'),
        'muted-fg': token('muted'),
        hairline: token('hairline'),
        control: token('control'),
        accent: token('accent'),
        'on-accent': token('on-accent'),
        link: token('link'),
        urgent: token('urgent'),
        field: token('field'),

        // Status dots
        'dot-ok': token('dot-ok'),
        'dot-warn': token('dot-warn'),
        'dot-error': token('dot-error'),
        'dot-off': token('dot-off'),

        // Category dots
        'cat-violet': token('cat-violet'),
        'cat-orange': token('cat-orange'),
        'cat-blue': token('cat-blue'),
        'cat-green': token('cat-green'),
        'cat-grey': token('cat-grey'),
        'cat-charcoal': token('cat-charcoal'),

        // Tag tone pairs
        'tone-urgent': token('tone-urgent-bg'),
        'tone-urgent-fg': token('tone-urgent-fg'),
        'tone-positive': token('tone-positive-bg'),
        'tone-positive-fg': token('tone-positive-fg'),
        'tone-info': token('tone-info-bg'),
        'tone-info-fg': token('tone-info-fg'),
        'tone-violet': token('tone-violet-bg'),
        'tone-violet-fg': token('tone-violet-fg'),
        'tone-neutral': token('tone-neutral-bg'),
        'tone-neutral-fg': token('tone-neutral-fg'),
        'tone-success': token('tone-success-bg'),
        'tone-success-fg': token('tone-success-fg'),

        // Aliases kept for existing component class names
        background: token('canvas'),
        surface: token('tile'),
        'surface-2': token('soft'),
        muted: token('soft'),
        border: token('hairline'),
        foreground: token('ink'),
        'foreground-muted': token('muted'),
        primary: token('accent'),
        'primary-ink': token('on-accent'),
        critical: token('tone-urgent-fg'),
        serious: token('urgent'),
        moderate: token('butter-muted'),
        minor: token('tone-info-fg'),
        success: token('tone-success-fg'),
        'status-fail': token('dot-error'),
        'status-review': token('dot-warn'),
        'status-pass': token('dot-ok'),
        'status-manual': token('cat-blue'),
        'status-na': token('dot-off'),
      },
      fontFamily: {
        heading: ['"Bricolage Grotesque Variable"', '"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        body: ['"Manrope Variable"', 'Manrope', 'system-ui', 'sans-serif'],
        code: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      borderRadius: {
        tile: 'var(--r-tile)',
        dialog: '26px',
        row: '18px',
        inset: '16px',
        compact: '14px',
        box: '6px',
      },
      fontSize: {
        'hero-num': ['var(--fs-hero)', { lineHeight: '0.82', letterSpacing: '-0.05em', fontWeight: '700' }],
        'large-heading': ['30px', { lineHeight: '1.05', letterSpacing: '-0.02em', fontWeight: '600' }],
        'feature-title': ['27px', { lineHeight: '1.15', letterSpacing: '-0.02em', fontWeight: '600' }],
        'section-heading': ['22px', { lineHeight: '1.2', letterSpacing: '-0.01em', fontWeight: '600' }],
        'stat-num': ['34px', { lineHeight: '1', letterSpacing: '-0.03em', fontWeight: '700' }],
        'display-label': ['19px', { lineHeight: '1.25', fontWeight: '600' }],
        meta: ['12px', { lineHeight: '1.45' }],
        secondary: ['12.5px', { lineHeight: '1.45' }],
        chip: ['13.5px', { lineHeight: '1.3', fontWeight: '600' }],
      },
    },
  },
  plugins: [],
};

export default config;
