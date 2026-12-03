/**
 * POST /api/subscribe — weekly email sign-up (articles page), double opt-in.
 * Saves the address in D1 as "pending" and emails a confirmation link (through the Apps Script, MailApp).
 * Only after the link is opened (/api/confirm) is the address "active" and copied to the Sheet tab "Subscribers".
 */
import { callSheets, clean, isProduction, json, newToken, nowIso, readJson, safeCell, sameOrigin, type Ctx } from '../_lib/sheets';
import { CONSENT } from '../_lib/store';
import { passesTurnstile } from '../_lib/turnstile';

const RESEND_AFTER_MS = 10 * 60 * 1000;

export const onRequestPost = async ({ request, env, waitUntil }: Ctx) => {
  if (!sameOrigin(request)) return json({ ok: false, error: 'origin' }, 403);
  const body = await readJson(request);
  if (!body) return json({ ok: false, error: 'bad-json' }, 400);
  if (clean(body.website, 200) || Number(body.elapsedMs ?? 9999) < 1500) return json({ ok: true }); // spam traps
  const email = clean(body.email, 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !body.consent) return json({ ok: false, error: 'invalid' }, 422);
  if (!(await passesTurnstile(env, request, body['cf-turnstile-response']))) return json({ ok: false, error: 'captcha' }, 403);
  const page = clean(body.page, 120);
  const lang = body.lang === 'en' ? 'en' : 'ka';

  if (!env.DB) {
    if (isProduction(env)) return json({ ok: false, error: 'not-configured' }, 503);
    const result = await callSheets(env, { type: 'subscribe', email: safeCell(email), page });
    return result.ok ? json({ ok: true, mock: result.mock }) : json({ ok: false, error: 'upstream' }, 502);
  }

  const now = nowIso();
  const existing = await env.DB.prepare('SELECT status, token, confirm_sent_at FROM subscribers WHERE email = ?').bind(email)
    .first<{ status: string; token: string; confirm_sent_at: string | null }>();
  // Same answer in every case, so the form never reveals whether an address is already on the list.
  if (existing?.status === 'active') return json({ ok: true });
  if (existing?.status === 'pending' && existing.confirm_sent_at && Date.now() - Date.parse(existing.confirm_sent_at) < RESEND_AFTER_MS) {
    return json({ ok: true });
  }

  const token = newToken();
  const upsert = (withLang: boolean) => env.DB!.prepare(
    `INSERT INTO subscribers (email, status, token, page, consent_version, created_at, confirm_sent_at${withLang ? ', lang' : ''})
     VALUES (?, 'pending', ?, ?, ?, ?, ?${withLang ? ', ?' : ''})
     ON CONFLICT(email) DO UPDATE SET status = 'pending', token = excluded.token, page = excluded.page,
       consent_version = excluded.consent_version, created_at = excluded.created_at, confirm_sent_at = excluded.confirm_sent_at,
       confirmed_at = NULL, unsubscribed_at = NULL${withLang ? ', lang = excluded.lang' : ''}`,
  ).bind(...[email, token, page, CONSENT.newsletter, now, now, ...(withLang ? [lang] : [])]).run();
  try {
    await upsert(true);
  } catch (err) {
    // Database without the `lang` column yet (migrations/0004 not applied).
    if (!/no column named lang|no such column: lang/i.test(String(err))) throw err;
    await upsert(false);
  }

  const origin = new URL(request.url).origin;
  waitUntil(callSheets(env, {
    type: 'confirm-email',
    email,
    confirmUrl: `${origin}/api/confirm?token=${token}${lang === 'en' ? '&lang=en' : ''}`,
    lang, // the Apps Script sends the English confirmation email for 'en'
  }).then((r) => { if (!r.ok) console.error('[subscribe] confirmation email failed'); }));
  return json({ ok: true });
};
