const path = require('path');

/**
 * Tailwind's config is pinned by absolute path rather than left to discovery.
 *
 * The tailwindcss PostCSS plugin resolves `tailwind.config.js` by searching
 * upward from process.cwd(). Next.js, however, loads THIS file from the project
 * directory — so when the dev server is started from the repo root
 * (`next dev taxiq`), cwd is the repo root, no tailwind.config.js exists there
 * or above it, and Tailwind silently falls back to its built-in default config,
 * whose `content` is empty. The result is a stylesheet with base styles and
 * ZERO utilities: the app renders unstyled, with no warning and no error, which
 * looks like a CSS bug rather than the path-resolution bug it is.
 *
 * __dirname here is always taxiq/, so this stays correct regardless of the
 * working directory the build or dev server is invoked from.
 */
module.exports = {
  plugins: {
    tailwindcss: { config: path.join(__dirname, 'tailwind.config.js') },
    autoprefixer: {},
  },
}