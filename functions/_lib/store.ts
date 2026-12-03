/**
 * Form submissions: saved in D1 first, then copied to the Google Sheet and announced on Telegram.
 * Used by functions/api/lead.ts (right after a submission) and by workers/jobs (retries).
 */
import { addMonths, callSheets, newId, nowIso, safeCell, sheetsConfigured } from './sheets';
import { emailConfigured, sendStaffEmail, sendTelegram, telegramConfigured } from './notify';
import type { Env } from './types';

/** Consent wording versions; the texts are in migrations/0001_forms.sql (table consent_texts). */
export const CONSENT = { contact: 'contact-2026-11', newsletter: 'newsletter-2026-12' } as const;

/** Months a meeting request or club sign-up is kept before the jobs Worker deletes it. */
export const RETENTION_MONTHS = 12;

/** After this many failed copies the jobs Worker stops retrying and alerts staff once. */
export const MAX_ATTEMPTS = 5;

export interface Submission {
  id: string;
  kind: 'lead' | 'club';
  received_at: string;
  parent_name: string;
  phone: string;
  child_age: number | null;
  preferred_time: string | null;
  clubs: string | null; // JSON array
  school: 'ours' | 'other' | null;
  source: string | null;
  page: string | null;
  /** Page language: 'ka' or 'en' (null for rows from before the English site). */
  lang: 'ka' | 'en' | null;
  consent_version: string;
  consented_at: string;
  sheet_synced_at: string | null;
  notified_at: string | null;
  emailed_at: string | null;
  sheet_url: string | null;
  attempts: number;
  last_error: string | null;
  purge_after: string;
}

export type NewSubmission = Pick<Submission, 'kind' | 'parent_name' | 'phone' | 'child_age' | 'preferred_time' | 'clubs' | 'school' | 'source' | 'page' | 'lang'>;

export async function insertSubmission(env: Env, s: NewSubmission): Promise<Submission> {
  const received = nowIso();
  const row: Submission = {
    ...s,
    id: newId(),
    received_at: received,
    consent_version: CONSENT.contact,
    consented_at: received,
    sheet_synced_at: null,
    notified_at: null,
    emailed_at: null,
    sheet_url: null,
    attempts: 0,
    last_error: null,
    purge_after: addMonths(received, RETENTION_MONTHS),
  };
  const values = [row.id, row.kind, row.received_at, row.parent_name, row.phone, row.child_age, row.preferred_time, row.clubs, row.school,
    row.source, row.page, row.consent_version, row.consented_at, row.purge_after];
  const columns = 'id, kind, received_at, parent_name, phone, child_age, preferred_time, clubs, school, source, page, consent_version, consented_at, purge_after';
  try {
    await env.DB!.prepare(`INSERT INTO submissions (${columns}, lang) VALUES (${values.map(() => '?').join(', ')}, ?)`).bind(...values, row.lang).run();
  } catch (err) {
    // Database without the `lang` column yet (migrations/0004 not applied): save the request anyway.
    if (!/no column named lang|no such column: lang/i.test(String(err))) throw err;
    console.warn('[store] submissions.lang missing: run npm run db:migrate');
    await env.DB!.prepare(`INSERT INTO submissions (${columns}) VALUES (${values.map(() => '?').join(', ')})`).bind(...values).run();
  }
  return row;
}

const clubList = (s: Submission): string[] => { try { return JSON.parse(s.clubs ?? '[]'); } catch { return []; } };

/** The row the Apps Script writes into the "Leads" or "Club signups" tab. */
function sheetPayload(s: Submission): Record<string, unknown> {
  const base = { id: s.id, received: s.received_at, name: safeCell(s.parent_name), phone: safeCell(s.phone), childAge: s.child_age ?? '', page: s.page ?? '', lang: s.lang ?? 'ka' };
  if (s.kind === 'club') {
    const clubs = clubList(s);
    return { ...base, type: 'club', school: s.school ?? 'ours', clubs: safeCell(clubs.join(', ')), clubCount: clubs.length, source: s.source ?? '' };
  }
  return { ...base, type: 'lead', preferredTime: safeCell(s.preferred_time ?? ''), source: s.source ?? '' };
}

/**
 * A Georgian number in international form without spaces (+995555123456), which Telegram turns into a
 * tap-to-call link. Anything that does not look Georgian is shown as typed.
 */
export function telPhone(raw: string): string {
  const d = raw.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('995')) return `+${d}`;
  if (d.length === 9) return `+995${d}`;
  return raw.trim().startsWith('+') ? `+${d}` : raw.trim();
}

/** Staff alerts stay in Georgian; this line says the parent used the English site (so may prefer English). */
const ENGLISH_PAGE = '🇬🇧 შევსებულია საიტის ინგლისურ ვერსიაზე';

/** Short Georgian alert: first name and a tap-to-call phone number; the rest is in the Sheet. */
export function alertText(env: Env, s: Submission): string {
  const first = s.parent_name.split(/\s+/)[0];
  const lines = [s.kind === 'club' ? '🧩 კლუბში ჩაწერა საიტიდან' : '📅 შეხვედრის მოთხოვნა საიტიდან', `მშობელი: ${first}`];
  lines.push(`ტელეფონი: ${telPhone(s.phone)}`);
  lines.push(`ბავშვის ასაკი: ${s.child_age ?? '—'}`);
  if (s.kind === 'club') {
    lines.push(`სკოლა: ${s.school === 'other' ? 'სხვა სკოლა' : 'ექტონის აკადემია'}`);
    lines.push(`კლუბები: ${clubList(s).join(', ') || '— (ზარისას შევარჩევთ)'}`);
  } else if (s.preferred_time) {
    lines.push(`სასურველი დრო: ${s.preferred_time}`);
  }
  if (s.lang === 'en') lines.push(ENGLISH_PAGE);
  lines.push(`ID: ${s.id}`);
  return lines.join('\n');
}

/** Staff email: full details (name and phone), since staff call back from it. */
export function emailText(s: Submission): { subject: string; body: string } {
  const clubs = clubList(s);
  const subject = (s.kind === 'club' ? 'კლუბში ჩაწერა საიტიდან: ' : 'ახალი მოთხოვნა საიტიდან: ') + s.parent_name;
  const lines = [`მშობელი: ${s.parent_name}`, `ტელეფონი: ${s.phone}`, `ბავშვის ასაკი: ${s.child_age ?? '—'}`];
  if (s.kind === 'club') {
    lines.push(`სკოლა: ${s.school === 'other' ? 'სხვა სკოლა' : 'ექტონის აკადემია'}`, `კლუბები: ${clubs.join(', ') || '— (ზარისას შევარჩევთ)'}`);
  } else {
    lines.push(`სასურველი დრო: ${s.preferred_time || '—'}`);
  }
  if (s.lang === 'en') lines.push(ENGLISH_PAGE);
  lines.push(`ფორმა: ${s.source ?? '—'} (${s.page ?? ''})`, `მიღებულია: ${s.received_at.slice(0, 16).replace('T', ' ')} UTC`, `ID: ${s.id}`);
  // The Apps Script adds the Sheet's link.
  return { subject, body: lines.join('\n') };
}

/**
 * Copy one submission to the Sheet and alert staff (Telegram, email), skipping whatever is already done or not configured.
 * Records the result in D1 so the jobs Worker can retry later.
 */
export async function syncSubmission(env: Env, s: Submission): Promise<void> {
  const errors: string[] = [];
  let sheet = s.sheet_synced_at;
  let notified = s.notified_at;
  let emailed = s.emailed_at;
  let sheetUrl = s.sheet_url;
  if (!sheet && sheetsConfigured(env)) {
    const r = await callSheets(env, sheetPayload(s));
    if (r.ok) {
      sheet = nowIso();
      if (typeof r.data?.url === 'string' && r.data.url.startsWith('https://')) sheetUrl = r.data.url;
    } else errors.push('sheet');
  }
  if (!notified && telegramConfigured(env)) {
    const url = sheetUrl || env.SHEET_URL;
    const button = url ? { text: '📋 ცხრილში ნახვა', url } : undefined;
    if (await sendTelegram(env, alertText(env, s), button)) notified = nowIso(); else errors.push('telegram');
  }
  if (!emailed && emailConfigured(env)) {
    const { subject, body } = emailText(s);
    if (await sendStaffEmail(env, subject, body)) emailed = nowIso(); else errors.push('email');
  }
  const tried = (!s.sheet_synced_at && sheetsConfigured(env)) || (!s.notified_at && telegramConfigured(env)) || (!s.emailed_at && emailConfigured(env));
  if (!tried) return;
  await env.DB!.prepare('UPDATE submissions SET sheet_synced_at = ?, notified_at = ?, emailed_at = ?, sheet_url = ?, attempts = attempts + 1, last_error = ? WHERE id = ?')
    .bind(sheet, notified, emailed, sheetUrl, errors.length ? errors.join(',') : null, s.id).run();
}
