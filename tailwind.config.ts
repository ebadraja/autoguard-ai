import type { Config } from 'tailwindcss'
import plugin from 'tailwindcss/plugin'

const v = (name: string) => `var(--color-${name})`

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: '#FFFFFF',
      navy: { DEFAULT: v('navy'), soft: v('navy-soft') },
      accent: { DEFAULT: v('accent'), hi: v('accent-hi'), text: v('accent-text') },
      teal: v('teal'),
      bg: { DEFAULT: v('bg'), alt: v('bg-alt') },
      surface: v('surface'),
      border: { DEFAULT: v('border'), strong: v('border-strong') },
      text: { DEFAULT: v('text'), muted: v('text-muted'), faint: v('text-faint'), inverse: v('text-inverse') },
      decor: v('decor-faint'),
      good: { bg: v('good-bg'), fg: v('good-fg'), border: v('good-border') },
      warn: { bg: v('warn-bg'), fg: v('warn-fg'), text: v('warn-text'), border: v('warn-border') },
      crit: { bg: v('crit-bg'), fg: v('crit-fg'), solid: v('crit-solid'), border: v('crit-border') },
    },
    borderRadius: { none: '0', sm: '4px', md: '8px', lg: '12px', pill: '999px' },
    boxShadow: {
      none: 'none',
      sm: 'var(--shadow-sm)',
      md: 'var(--shadow-md)',
      lg: 'var(--shadow-lg)',
      xl: 'var(--shadow-xl)',
      crit: 'var(--shadow-crit)',
    },
    fontFamily: {
      sans: ['Inter', 'system-ui', 'sans-serif'],
      mono: ['"JetBrains Mono"', 'Consolas', 'monospace'],
    },
    fontSize: {
      display: ['32px', { lineHeight: '1.1', letterSpacing: '-0.02em', fontWeight: '700' }],
      h1: ['24px', { lineHeight: '1.2', letterSpacing: '-0.01em', fontWeight: '700' }],
      h2: ['20px', { lineHeight: '1.3', letterSpacing: '-0.01em', fontWeight: '600' }],
      h3: ['16px', { lineHeight: '1.4', fontWeight: '600' }],
      body: ['14px', { lineHeight: '1.5' }],
      small: ['12px', { lineHeight: '1.4', fontWeight: '500' }],
      label: ['11px', { lineHeight: '1.3', letterSpacing: '0.04em', fontWeight: '600' }],
      kpi: ['28px', { lineHeight: '1', letterSpacing: '-0.02em', fontWeight: '700' }],
      'kpi-lcd': ['36px', { lineHeight: '1', letterSpacing: '-0.03em', fontWeight: '800' }],
      hero: ['56px', { lineHeight: '1', letterSpacing: '-0.03em', fontWeight: '800' }],
      mono: ['13px', { lineHeight: '1.4', fontWeight: '500' }],
    },
    extend: {
      transitionTimingFunction: { out: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      transitionDuration: { DEFAULT: '240ms' },
    },
  },
  // The app shell sets data-view, so previews work at any window size.
  plugins: [
    plugin(({ addVariant }) => {
      addVariant('lcd', '[data-view="lcd"] &')
      addVariant('mobile', '[data-view="mobile"] &')
      addVariant('compact', ['[data-view="lcd"] &', '[data-view="mobile"] &'])
    }),
  ],
} satisfies Config
