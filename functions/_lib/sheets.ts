/**
 * Shared helpers for Cloudflare Pages Functions and the jobs Worker (workers/jobs).
 * Form data is saved in Cloudflare D1 first (functions/_lib/store.ts), then copied to the staff Google Sheet
 * through a Google Apps Script web app (google/apps-script/Code.gs). See docs/BACKEND.md.
 */
import type { Env } from './types';
export type { Ctx, Env } from './types';

export const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...headers } });

/** Only accept requests from our own pages (same origin) to make abuse a little harder. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true; // some privacy browsers drop it; the honeypot, Turnstile and validation still apply
  try { return new URL(origin).host === new URL(request.url).host; } catch { return false; }
}

export const clean = (v: unknown, max: number) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

/** Sheets treats values starting with = + - @ as formulas. Prefix them so a form can't inject one. */
export const safeCell = (v: string) => (/^[=+\-@]/.test(v) ? `'${v}` : v);

export const isProduction = (env: Env) => env.DEPLOY_ENV === 'production';
export const sheetsConfigured = (env: Env) => !!(env.SHEETS_WEBHOOK_URL && env.SHEETS_WEBHOOK_SECRET);

/**
 * Send one request to the Apps Script web app. Without its two settings: on the live site this is an error
 * (never pretend), elsewhere it logs and answers { mock: true } so the forms can be tried locally.
 */
export async function callSheets(env: Env, payload: Record<string, unknown>): Promise<{ ok: boolean; mock?: boolean; data?: any }> {
  if (!sheetsConfigured(env)) {
    if (isProduction(env)) return { ok: false };
    console.log('[sheets:mock]', payload.type);
    return { ok: true, mock: true };
  }
  try {
    const res = await fetch(env.SHEETS_WEBHOOK_URL!, {
      method: 'POST',
      headers: { 'content-type': 'text/plain;charset=utf-8' }, // Apps Script reads e.postData.contents
      body: JSON.stringify({ ...payload, secret: env.SHEETS_WEBHOOK_SECRET }),
      redirect: 'follow',
    });
    if (!res.ok) return { ok: false };
    const data = (await res.json().catch(() => null)) as { ok?: boolean } | null;
    return { ok: !!data?.ok, data };
  } catch {
    return { ok: false };
  }
}

/** Read a JSON body; null when it is not JSON. */
export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try { const b = await request.json(); return b && typeof b === 'object' ? (b as Record<string, unknown>) : null; } catch { return null; }
}

export const nowIso = () => new Date().toISOString();

/** Time-sortable random id, e.g. "mjx2k8f3-4b1c9e7a2d". */
export function newId(): string {
  const rand = crypto.getRandomValues(new Uint8Array(5));
  return `${Date.now().toString(36)}-${[...rand].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
}

/** Random URL-safe token for confirm / unsubscribe links. */
export function newToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function addMonths(iso: string, months: number): string {
  const d = new Date(iso);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString();
}

/** Edge-cache key for the weekly-question tallies (/api/votes). */
export const votesCacheKey = (request: Request, q: number) => new Request(new URL(`/api/votes?q=${q}`, request.url).toString());

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Language of a newsletter link: `?lang=en` is added to the links sent from the English site. */
export const linkLang = (request: Request): 'ka' | 'en' => (new URL(request.url).searchParams.get('lang') === 'en' ? 'en' : 'ka');

/** A small standalone page (Georgian, or English with lang 'en') for the newsletter confirm / unsubscribe links. `formHtml` is trusted markup. */
export function messagePage(title: string, text: string, formHtml = '', status = 200, lang: 'ka' | 'en' = 'ka'): Response {
  const en = lang === 'en';
  const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>${esc(title)} · ${en ? 'Acton Academy' : 'ექტონის აკადემია'}</title>
<style>body{margin:0;font-family:system-ui,-apple-system,"Noto Sans Georgian",sans-serif;background:#F1F8FE;color:#0B1F4A;display:grid;place-items:center;min-height:100vh;padding:24px;box-sizing:border-box}
main{background:#fff;border-radius:24px;padding:32px;max-width:440px;display:flex;flex-direction:column;gap:14px}h1{font-size:24px;margin:0}p{margin:0;line-height:1.55}
a,button{color:#0B1F4A;font-weight:700}button{font:inherit;font-weight:700;background:#00C0FF;border:0;border-radius:999px;padding:12px 22px;cursor:pointer}</style></head>
<body><main><h1>${esc(title)}</h1><p>${esc(text)}</p>${formHtml}<p><a href="${en ? '/en/' : '/'}">${en ? 'Back to the website →' : 'საიტზე დაბრუნება →'}</a></p></main></body></html>`;
  return new Response(html, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': 'noindex', 'cache-control': 'no-store' } });
}
