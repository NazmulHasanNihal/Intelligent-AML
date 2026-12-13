/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: 'var(--theme-canvas)',
        surface: 'var(--theme-surface)',
        'surface-raised': 'var(--theme-panel-raised)',
        'surface-hover': 'var(--surface-hover)',
        popover: 'var(--popover)',
        border: 'var(--theme-line)',
        'border-subtle': 'var(--theme-line-subtle)',
        'border-strong': 'var(--border-strong)',
        foreground: 'var(--theme-fg)',
        'muted-foreground': 'var(--theme-muted)',
        accent: {
          DEFAULT: 'var(--theme-accent)',
          hover: 'var(--accent-hover)',
          subtle: 'var(--accent-subtle)',
          text: 'var(--accent-text)',
        },
        critical: {
          DEFAULT: 'var(--theme-tier-1)',
          bg: 'var(--theme-tier-1-bg)',
          border: 'var(--theme-tier-1-border)',
          text: 'var(--critical-text)',
        },
        review: {
          DEFAULT: 'var(--theme-tier-2)',
          bg: 'var(--theme-tier-2-bg)',
          border: 'var(--theme-tier-2-border)',
          text: 'var(--review-text)',
        },
        cleared: {
          DEFAULT: 'var(--theme-tier-3)',
          bg: 'var(--theme-tier-3-bg)',
          border: 'var(--theme-tier-3-border)',
          text: 'var(--cleared-text)',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['var(--font-ibm-plex-mono)', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        DEFAULT: 'var(--radius-md)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
      },
      boxShadow: {
        sm: 'var(--shadow-sm)',
        DEFAULT: 'var(--shadow-card)',
        md: 'var(--shadow-md)',
        lg: 'var(--shadow-elevated)',
        drawer: 'var(--shadow-drawer)',
      },
      transitionTimingFunction: {
        ease: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
      },
    },
  },
  plugins: [],
};
