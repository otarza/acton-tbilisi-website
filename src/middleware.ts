/**
 * Runs for every page (at build time, since the site is static). On English pages it rewrites internal links to
 * their /en/ version (see localizeLinks in src/i18n/routing.ts), so content and components can keep writing "/faq".
 */
import { defineMiddleware } from 'astro:middleware';
import { localizeLinks } from '@/i18n/routing';
import { langOf } from '@/i18n/routing';
import { defaultLang } from '@/i18n/ui';

export const onRequest = defineMiddleware(async (context, next) => {
  const response = await next();
  const lang = langOf(context);
  if (lang === defaultLang || !response.headers.get('content-type')?.includes('text/html')) return response;
  const html = await response.text();
  return new Response(localizeLinks(html, lang), { status: response.status, statusText: response.statusText, headers: response.headers });
});
