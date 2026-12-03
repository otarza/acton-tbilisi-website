/**
 * Language-aware URLs. Georgian (the default) has no prefix: /about. English lives under /en: /en/about.
 * Every Georgian page has an English twin at the same path under /en (untranslated content falls back to
 * Georgian, marked as such), so the language switcher can always link to the equivalent page.
 */
import { defaultLang, languages, type Lang } from './ui';

/** The page's language, from the URL (Astro sets `currentLocale` from the i18n config). */
export function langOf(astro: { currentLocale?: string | undefined }): Lang {
  return (languages as readonly string[]).includes(astro.currentLocale ?? '') ? (astro.currentLocale as Lang) : defaultLang;
}

const prefix = (lang: Lang) => (lang === defaultLang ? '' : `/${lang}`);

/** Language prefix of a path, or undefined for a Georgian path: "/en/about" → "en". */
function pathLang(path: string): Lang | undefined {
  const first = path.split(/[/?#]/)[1];
  return languages.find((l) => l !== defaultLang && l === first);
}

/** True for links that are not pages (assets, API, files with an extension, other sites). */
function isNotAPage(path: string): boolean {
  if (!path.startsWith('/') || path.startsWith('//')) return true;
  const pathname = path.split(/[?#]/)[0];
  return /^\/(_astro|api|_image)(\/|$)/.test(pathname) || /\.[a-z0-9]{2,12}$/i.test(pathname);
}

/** The same path without its language prefix: "/en/clubs/art" → "/clubs/art", "/en" → "/". */
export function stripLang(path: string): string {
  const lang = pathLang(path);
  if (!lang) return path;
  const rest = path.slice(lang.length + 1);
  return rest === '' ? '/' : rest.startsWith('/') ? rest : `/${rest}`;
}

/** A site link for a language: ("/about", "en") → "/en/about"; ("/#join", "en") → "/en/#join". Leaves other links alone. */
export function localizePath(path: string, lang: Lang): string {
  if (isNotAPage(path)) return path;
  const base = stripLang(path);
  if (lang === defaultLang) return base;
  return `${prefix(lang)}${base}`; // "/" → "/en/", "/#join" → "/en/#join"
}

/**
 * Rewrite internal links in a finished English page: <a href="/faq"> → <a href="/en/faq">. Runs in src/middleware.ts,
 * so links written in content files ("/philosophy", "/#join") and components work in every language without changes.
 * Links that carry an `hreflang` attribute (the language switcher) are left as they are.
 */
export function localizeLinks(html: string, lang: Lang): string {
  if (lang === defaultLang) return html;
  return html.replace(/<(a|form)\b[^>]*>/g, (tag) => {
    if (/\shreflang=/.test(tag)) return tag;
    return tag.replace(/(\s(?:href|action)=")([^"]*)"/, (_, attr, href) => `${attr}${localizePath(href, lang)}"`);
  });
}
