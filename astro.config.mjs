// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { existsSync, readFileSync } from 'node:fs';

// The public address of the site (canonical URLs, sitemap, Open Graph).
const SITE = process.env.SITE_URL || 'https://actonsaburtalo.edu.ge';

// ---- Sitemap helpers (read the content files directly: the sitemap is built outside Astro's content layer) ----
const CONTENT = new URL('./src/content/', import.meta.url);
const has = (/** @type {string} */ file) => existsSync(new URL(file, CONTENT));
/** Page-copy file of each page (same list as ROUTE_FILES in src/lib/content.ts). */
const PAGE_FILES = /** @type {Record<string, string>} */ ({
  '': 'home', '/about': 'about', '/privacy': 'privacy', '/price': 'price', '/faq': 'faq',
  '/questions': 'questions', '/articles': 'articles', '/clubs': 'clubs', '/philosophy': 'philosophy',
});
/** True when the page at `path` (no language prefix, no trailing slash) has its own English text. */
function translatedToEnglish(/** @type {string} */ path) {
  let m;
  if ((m = path.match(/^\/articles\/authors\/([^/]+)$/))) return has(`team/en/${m[1]}.md`);
  if ((m = path.match(/^\/articles\/([^/]+)$/))) return has(`articles/en/${m[1]}.md`);
  if ((m = path.match(/^\/clubs\/([^/]+)$/))) return has(`clubs/en/${m[1]}.md`);
  const page = PAGE_FILES[path];
  return page ? has(`pages/en/${page}.yaml`) || has(`pages/en/${page}.md`) : true;
}
/** Publish date of an article (its Georgian frontmatter `date`), or undefined. */
function articleDate(/** @type {string} */ path) {
  const m = path.match(/^\/articles\/([^/]+)$/);
  if (!m || m[1] === 'authors' || !has(`articles/ka/${m[1]}.md`)) return undefined;
  const d = readFileSync(new URL(`articles/ka/${m[1]}.md`, CONTENT), 'utf8').match(/^date:\s*["']?(\d{4}-\d{2}-\d{2})/m);
  return d ? new Date(d[1]).toISOString() : undefined;
}

export default defineConfig({
  site: SITE,
  output: 'static', // plain HTML files; the only server code lives in /functions (Cloudflare Pages Functions)
  trailingSlash: 'ignore',
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/design-system'),
      // Each URL lists its other-language twin (hreflang), like the <link rel="alternate"> tags in BaseLayout.
      i18n: { defaultLocale: 'ka', locales: { ka: 'ka', en: 'en' } },
      // Untranslated English pages are Georgian duplicates: left out, and their Georgian twin lists no English
      // alternate (BaseLayout does the same with noindex + no hreflang). Articles get their publish date as lastmod.
      serialize(item) {
        const path = new URL(item.url).pathname.replace(/\/$/, '');
        const isEn = path === '/en' || path.startsWith('/en/');
        const base = isEn ? path.slice(3) : path;
        if (!translatedToEnglish(base)) {
          if (isEn) return undefined;
          item.links = undefined;
        }
        const lastmod = articleDate(base);
        if (lastmod) item.lastmod = lastmod;
        return item;
      },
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
