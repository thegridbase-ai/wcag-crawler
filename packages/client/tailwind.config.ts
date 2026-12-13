import type { Config } from 'tailwindcss';

/**
 * AccessPulse design tokens. Dark-first "night lab" palette: ink background,
 * glass surfaces and a violet → cyan → lime pulse gradient. Every text token is
 * checked for at least 4.5:1 against `background` and `surface`.
 */
const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        background: '#07090f', // ink
        surface: '#0e121b',
        'surface-2': '#141a26',
        border: '#232b3b',
        muted: '#1a2130',

        foreground: '#eef1f7',
        'foreground-muted': '#a3adc2', // 8.6:1 on background

        primary: '#c6f432', // lime, used with ink text
        'primary-ink': '#0b0f07',
        accent: '#8f7cff', // violet
        cyan: '#3ee0f5',
        lime: '#c6f432',

        // Severity (text-safe on dark surfaces)
        critical: '#ff6b6b',
        serious: '#ff9f43',
        moderate: '#f5c84b',
        minor: '#6cb4ff',
        success: '#3ddc97',

        // Conformance statuses
        'status-fail': '#ff6b6b',
        'status-review': '#f5c84b',
        'status-pass': '#3ddc97',
        'status-manual': '#8f9dff',
        'status-na': '#8792a6',
      },
      fontFamily: {
        heading: ['"Bricolage Grotesque Variable"', '"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        body: ['"Instrument Sans"', 'system-ui', 'sans-serif'],
        code: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        xl: '12px',
        '2xl': '16px',
        '3xl': '24px',
      },
      boxShadow: {
        soft: '0 1px 0 rgba(255,255,255,0.04) inset, 0 8px 24px rgba(0,0,0,0.25)',
        card: '0 1px 0 rgba(255,255,255,0.05) inset, 0 10px 30px rgba(0,0,0,0.25)',
        elevated: '0 1px 0 rgba(255,255,255,0.06) inset, 0 18px 50px rgba(0,0,0,0.45)',
        float: '0 20px 60px rgba(0,0,0,0.55)',
        glow: '0 0 0 1px rgba(198,244,50,0.35), 0 0 32px rgba(198,244,50,0.25)',
        'glow-violet': '0 0 0 1px rgba(143,124,255,0.4), 0 0 40px rgba(143,124,255,0.25)',
      },
      keyframes: {
        beam: {
          '0%': { transform: 'translateX(-30%)' },
          '100%': { transform: 'translateX(130%)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        pulseRing: {
          '0%': { transform: 'scale(0.9)', opacity: '0.7' },
          '100%': { transform: 'scale(1.6)', opacity: '0' },
        },
        rise: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '0% 50%' },
          '100%': { backgroundPosition: '200% 50%' },
        },
      },
      animation: {
        beam: 'beam 3.6s cubic-bezier(.6,.1,.3,1) infinite',
        float: 'float 6s ease-in-out infinite',
        'pulse-ring': 'pulseRing 2.2s ease-out infinite',
        rise: 'rise .6s cubic-bezier(.2,.7,.2,1) both',
        shimmer: 'shimmer 6s linear infinite',
      },
    },
  },
  plugins: [],
};

export default config;
