// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// The public address of the site (canonical URLs, sitemap, Open Graph).
const SITE = process.env.SITE_URL || 'https://actonsaburtalo.edu.ge';

export default defineConfig({
  site: SITE,
  output: 'static', // plain HTML files; the only server code lives in /functions (Cloudflare Pages Functions)
  trailingSlash: 'ignore',
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/design-system'),
      // Each URL lists its other-language twin (hreflang), like the <link rel="alternate"> tags in BaseLayout.
      i18n: { defaultLocale: 'ka', locales: { ka: 'ka-GE', en: 'en' } },
    }),
  ],
  i18n: {
    // Georgian is the default and source language, at the plain URLs (/about). English is under /en (/en/about).
    // English pages are thin twins in src/pages/en/; English text lives in src/content/**/en/ and src/i18n/en.ts.
    // See docs/I18N.md.
    locales: ['ka', 'en'],
    defaultLocale: 'ka',
    routing: { prefixDefaultLocale: false },
  },
  image: {
    layout: 'constrained',
  },
});
