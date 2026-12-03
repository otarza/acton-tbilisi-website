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
 * A site page link with the trailing slash the live site uses: "/about" → "/about/", "/clubs?club=art#join" →
 * "/clubs/?club=art#join". Without it every click costs a redirect (the host answers 308 to the slash form).
 * Leaves other links (assets, API, other sites, "#…") alone.
 */
export function withSlash(path: string): string {
  if (isNotAPage(path)) return path;
  const i = path.search(/[?#]/);
  const pathname = i === -1 ? path : path.slice(0, i);
  return pathname.endsWith('/') ? path : `${pathname}/${i === -1 ? '' : path.slice(i)}`;
}

/**
 * Rewrite internal links in a finished page: on English pages <a href="/faq"> → <a href="/en/faq/">, on Georgian pages
 * <a href="/faq"> → <a href="/faq/">. Runs in src/middleware.ts, so links written in content files ("/philosophy",
 * "/#join") and components work in every language without changes. Links that carry an `hreflang` attribute (the
 * language switcher) keep their language and only get the trailing slash.
 */
export function localizeLinks(html: string, lang: Lang): string {
  return html.replace(/<(a|form)\b[^>]*>/g, (tag) => {
    const keepLang = /\shreflang=/.test(tag);
    return tag.replace(/(\s(?:href|action)=")([^"]*)"/, (_, attr, href) => `${attr}${withSlash(keepLang ? href : localizePath(href, lang))}"`);
  });
}
