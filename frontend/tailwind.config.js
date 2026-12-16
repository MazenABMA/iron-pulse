/**
 * IRON PULSE design tokens — taken from the Stitch design system (docs/stitch-design-system.md).
 * Stitch names are available directly (bg-surface-container, text-on-surface-variant, …) and the
 * short aliases (ink / steel / bone / pulse) map onto the same values.
 */
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#DC2626', hover: '#B91C1C', container: '#450A0A' },
        'on-primary-container': '#FECACA',
        accent: '#EF4444',
        background: '#0B0C0E',
        surface: {
          DEFAULT: '#121417',
          lowest: '#0E1013',
          low: '#16191E',
          container: '#1D2128',
          high: '#252A32',
          highest: '#2F3540',
        },
        'on-surface': '#F3F4F6',
        'on-surface-variant': '#A1A8B3',
        outline: { DEFAULT: '#3E4552', variant: '#262B34' },
        success: { DEFAULT: '#16A34A', container: '#052E16', on: '#86EFAC' },
        warning: { DEFAULT: '#D97706', container: '#451A03', on: '#FDE68A' },
        info: { DEFAULT: '#2563EB', container: '#172554', on: '#93C5FD' },
        danger: { container: '#450A0A', on: '#FCA5A5' },
        // aliases
        ink: { DEFAULT: '#0B0C0E', 900: '#0B0C0E', 850: '#121417', 800: '#1D2128', 700: '#262B34', 600: '#3E4552', 500: '#2F3540' },
        steel: { DEFAULT: '#A1A8B3', 300: '#D1D5DB', 400: '#A1A8B3', 500: '#9CA3AF', 600: '#6B7280', 700: '#4B5563' },
        bone: '#F3F4F6',
        pulse: { DEFAULT: '#DC2626', 400: '#EF4444', 500: '#DC2626', 600: '#B91C1C', 700: '#450A0A' },
      },
      fontFamily: {
        display: ['Alatsi', 'Impact', 'sans-serif'],
        headline: ['Alatsi', 'Impact', 'sans-serif'],
        sans: ['"Instrument Sans"', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['"Spline Sans Mono"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        'display-lg': ['56px', { lineHeight: '62px', letterSpacing: '0.5px' }],
        'display-md': ['40px', { lineHeight: '46px', letterSpacing: '0.25px' }],
        'display-sm': ['28px', { lineHeight: '34px' }],
        'headline-lg': ['32px', { lineHeight: '38px', letterSpacing: '0.25px' }],
        'headline-md': ['24px', { lineHeight: '30px', letterSpacing: '0.15px' }],
        'headline-sm': ['20px', { lineHeight: '26px', letterSpacing: '0.15px' }],
        'label-lg': ['14px', { lineHeight: '20px', letterSpacing: '0.4px', fontWeight: '600' }],
        'label-md': ['12px', { lineHeight: '16px', letterSpacing: '0.5px', fontWeight: '600' }],
        'label-sm': ['11px', { lineHeight: '14px', letterSpacing: '0.6px', fontWeight: '600' }],
      },
      borderRadius: { none: '0px', sm: '2px', DEFAULT: '4px', md: '6px', lg: '8px' },
      letterSpacing: { brand: '0.2em', wide2: '0.08em' },
      transitionDuration: { state: '120ms', enter: '220ms', exit: '150ms' },
      transitionTimingFunction: { state: 'cubic-bezier(0.2, 0, 0, 1)', enter: 'cubic-bezier(0.16, 1, 0.3, 1)' },
      keyframes: { shimmer: { '100%': { transform: 'translateX(100%)' } } },
      animation: { shimmer: 'shimmer 1.6s infinite' },
    },
  },
  plugins: [],
};
