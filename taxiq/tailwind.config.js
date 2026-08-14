// POSIX separators, deliberately: Tailwind globs with fast-glob, which treats a
// backslash as an escape character, so path.join()'s Windows output silently
// matches NOTHING. Build the glob by hand instead.
const ROOT = __dirname.replace(/\\/g, '/');

/** @type {import('tailwindcss').Config} */
module.exports = {
  // Resolved against THIS FILE, not process.cwd().
  //
  // A bare './src/**' glob silently produces an EMPTY utility stylesheet when
  // Next is started from a directory other than taxiq/ — e.g.
  // `next dev taxiq` run from the repo root, where ./src does not exist.
  // Tailwind does not warn: it matches zero files, emits zero utilities, and
  // the app renders with base styles only, which looks like a CSS bug rather
  // than a path bug. Anchoring to __dirname makes the build correct regardless
  // of the working directory it is invoked from.
  content: [
    `${ROOT}/src/**/*.{js,ts,jsx,tsx,mdx}`,
  ],
  darkMode: 'class',
  theme: {
    container: {
      center: true,
      padding: '1rem',
    },
    extend: {
      colors: {
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        primary: {
          DEFAULT: 'var(--primary)',
          foreground: 'var(--primary-foreground)',
        },
        secondary: {
          DEFAULT: 'var(--secondary)',
          foreground: 'var(--secondary-foreground)',
        },
        accent: {
          DEFAULT: 'var(--accent)',
          foreground: 'var(--accent-foreground)',
        },
        muted: {
          DEFAULT: 'var(--muted)',
          foreground: 'var(--muted-foreground)',
        },
        card: {
          DEFAULT: 'var(--card)',
          foreground: 'var(--card-foreground)',
        },
        border: 'var(--border)',
        input: 'var(--input)',
        ring: 'var(--ring)',
        success: 'var(--success)',
        warning: 'var(--warning)',
        danger: 'var(--danger)',
        premium: 'var(--premium)',
        firm: 'var(--firm)',
        free: 'var(--free)',
      },
      borderRadius: {
        sm: 'calc(var(--radius) - 4px)',
        md: 'calc(var(--radius) - 2px)',
        lg: 'var(--radius)',
        xl: 'calc(var(--radius) + 4px)',
        '2xl': 'calc(var(--radius) + 8px)',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'sans-serif'],
        display: ['var(--font-display)', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
      animation: {
        'ticker': 'ticker 40s linear infinite',
        'fade-in': 'fadeIn 300ms ease forwards',
        'pulse-dot': 'pulseDot 2s ease-in-out infinite',
        'spin-slow': 'spin 3s linear infinite',
      },
    },
  },
  plugins: [require('@tailwindcss/typography')],
};