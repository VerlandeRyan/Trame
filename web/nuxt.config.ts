/**
 * Nuxt configuration. Interface languages: French is the default, without a URL prefix.
 * Adding a language = a file in i18n/locales/ + an entry here; the fallback is French.
 */
export default defineNuxtConfig({
  compatibilityDate: '2026-10-01',
  devtools: { enabled: false },
  ssr: true,

  modules: ['@nuxtjs/i18n', '@nuxt/icon', '@nuxt/eslint'],

  // Fonts served by our own server (OFL licence): Big Shoulders Display 700, Latin subset, for
  // titles; Sofia Sans as a variable font (every weight), each subset loaded only when used.
  css: [
    '@fontsource/big-shoulders-display/latin-700',
    '@fontsource-variable/sofia-sans/wght',
    '@fontsource-variable/sofia-sans/wght-italic',
    '~/assets/styles/main.scss',
  ],

  // Fonts stay files: inlined, the small Cyrillic subset of Sofia Sans would weigh on every page,
  // while the browser only downloads the subsets a page needs.
  vite: {
    build: {
      assetsInlineLimit: (filePath) => (filePath.endsWith('.woff2') ? false : undefined),
    },
  },

  runtimeConfig: {
    // Overridden by NUXT_API_BASE (server): internal address of the API.
    apiBase: 'http://localhost:3000',
    public: {
      // Component gallery page: enabled outside production, or via NUXT_PUBLIC_COMPONENT_GALLERY=true.
      componentGallery: process.env.NODE_ENV !== 'production',
    },
  },

  // Linked stylesheets, not inlined ones: the server inlines component styles in render order
  // (page first) while the browser loads them dependencies first, so two rules of the same
  // specificity (`.panel` and a page class) would win differently after hydration and the page
  // would jump.
  features: { inlineStyles: false },

  // Base headers on every response, API relay included. A CSP will come separately (nonce).
  routeRules: {
    '/**': {
      headers: {
        'X-Frame-Options': 'DENY',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      },
    },
  },

  i18n: {
    defaultLocale: 'fr',
    strategy: 'prefix_except_default',
    detectBrowserLanguage: false,
    // Public URL (hreflang links): local default, to be provided by the environment later.
    baseUrl: process.env.NUXT_PUBLIC_BASE_URL ?? 'http://localhost:3000',
    locales: [
      { code: 'fr', language: 'fr-FR', name: 'Français', file: 'fr.json' },
      { code: 'en', language: 'en-GB', name: 'English', file: 'en.json' },
    ],
    // Falls back to French for missing keys (see i18n.config.ts).
    vueI18n: './i18n.config.ts',
  },

  icon: {
    // Tabler icons served by our own server: no CDN and no icon font.
    provider: 'none',
    // Icon names also live in `.ts` files (utils/navigation.ts), which the default scan skips.
    clientBundle: { scan: { globInclude: ['**/*.{vue,ts}'] } },
    serverBundle: { collections: ['tabler'] },
  },

  app: {
    head: {
      meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }],
      link: [
        // `sizes` keeps Chrome from preferring the .ico to the SVG.
        { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
        { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
      ],
    },
  },
})
