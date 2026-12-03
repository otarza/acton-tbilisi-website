/**
 * POST /api/lead — "book a meeting" form (LeadForm) and, with `type: "club"`, the /clubs sign-up form.
 * Saves the request in D1, answers the parent, then copies it to the Google Sheet ("Leads" / "Club signups")
 * and alerts staff on Telegram in the background. The jobs Worker retries anything that did not go through.
 */
import { callSheets, clean, isProduction, json, readJson, safeCell, sameOrigin, type Ctx } from '../_lib/sheets';
import { insertSubmission, syncSubmission, type NewSubmission } from '../_lib/store';
import { passesTurnstile } from '../_lib/turnstile';

export const onRequestPost = async ({ request, env, waitUntil }: Ctx) => {
  if (!sameOrigin(request)) return json({ ok: false, error: 'origin' }, 403);
  const body = await readJson(request);
  if (!body) return json({ ok: false, error: 'bad-json' }, 400);

  // Spam traps: hidden "website" field must be empty and a human needs >2s to fill the form.
  if (clean(body.website, 200) || Number(body.elapsedMs ?? 9999) < 2000) return json({ ok: true });

  const name = clean(body.name, 80);
  const phone = clean(body.phone, 30);
  const childAge = clean(body.childAge, 3);
  if (!name || !/^[+\d][\d\s()-]{5,}$/.test(phone) || !body.consent) return json({ ok: false, error: 'invalid' }, 422);
  const age = childAge ? Number(childAge) : null;
  if (age !== null && !(Number.isInteger(age) && age >= 3 && age <= 17)) return json({ ok: false, error: 'invalid' }, 422);

  const isClub = body.type === 'club';
  if (isClub && age !== null && !(age >= 5 && age <= 17)) return json({ ok: false, error: 'invalid' }, 422);
  const clubs = isClub ? (Array.isArray(body.clubs) ? body.clubs : []).slice(0, 20).map((c) => clean(c, 60)).filter(Boolean) : [];

  if (!(await passesTurnstile(env, request, body['cf-turnstile-response']))) return json({ ok: false, error: 'captcha' }, 403);

  const submission: NewSubmission = {
    kind: isClub ? 'club' : 'lead',
    parent_name: name,
    phone,
    child_age: age,
    preferred_time: isClub ? null : clean(body.preferredTime, 80) || null,
    clubs: isClub ? JSON.stringify(clubs) : null,
    school: isClub ? (body.school === 'other' ? 'other' : 'ours') : null,
    source: clean(body.source, 40) || null,
    page: clean(body.page, 120) || null,
    lang: body.lang === 'en' ? 'en' : 'ka', // the page language (English pages are under /en)
  };

  if (!env.DB) {
    // No database bound (should not happen on Cloudflare: see wrangler.toml). Never fake success on the live site.
    if (isProduction(env)) { console.error('[lead] DB binding missing'); return json({ ok: false, error: 'not-configured' }, 503); }
    const r = await callSheets(env, { type: submission.kind, name: safeCell(name), phone: safeCell(phone), childAge, clubs: clubs.join(', '), clubCount: clubs.length, lang: submission.lang });
    return r.ok ? json({ ok: true, mock: r.mock }) : json({ ok: false, error: 'upstream' }, 502);
  }

  let row;
  try {
    row = await insertSubmission(env, submission);
  } catch (err) {
    console.error('[lead] insert failed', String(err));
    return json({ ok: false, error: 'store' }, 503);
  }
  waitUntil(syncSubmission(env, row).catch((err) => console.error('[lead] sync failed', row.id, String(err))));
  return json({ ok: true, id: row.id });
};
