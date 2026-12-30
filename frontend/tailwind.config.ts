import type { Config } from 'tailwindcss';

/**
 * Colours resolve to CSS custom properties holding space-separated RGB
 * channels, so Tailwind's own opacity modifiers (`bg-primary/10`) work
 * against the active theme. Theme tokens live in `src/styles/index.css`.
 */
const themeColor = (name: string) => `rgb(var(--color-${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: themeColor('background'),
        surface: themeColor('surface'),
        border: themeColor('border'),
        primary: themeColor('primary'),
        secondary: themeColor('secondary'),
        content: themeColor('content'),
        muted: themeColor('muted'),
        danger: themeColor('danger'),
        'on-primary': themeColor('on-primary'),
        accent: themeColor('accent'),
        'on-accent': themeColor('on-accent'),
      },
      fontFamily: {
        sans: ['"Anek Latin"', 'system-ui', 'sans-serif'],
        // Same family, set wider for headings.
        display: [
          '"Anek Latin", system-ui, sans-serif',
          { fontVariationSettings: '"wdth" 112' },
        ],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        // Only the easter-egg room uses this.
        pixel: ['"Press Start 2P"', 'ui-monospace', 'monospace'],
      },
      transitionTimingFunction: {
        DEFAULT: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
} satisfies Config;
