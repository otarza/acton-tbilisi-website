/**
 * acton-forms-jobs — scheduled jobs for the website's form database (D1 "acton-forms").
 * Cloudflare Pages has no cron, so this small Worker runs next to the site with the same database. See docs/BACKEND.md.
 *
 *   every 10 minutes   retry the Sheet copy, Telegram alert or staff email for requests where it did not go through
 *   daily 02:00 UTC    delete data past its retention date
 *   Monday 05:00 UTC   weekly summary to the staff Telegram group (09:00 in Tbilisi)
 */
import { nowIso, sheetsConfigured } from '../../../functions/_lib/sheets';
import { emailConfigured, sendTelegram, telegramConfigured } from '../../../functions/_lib/notify';
import { MAX_ATTEMPTS, syncSubmission, type Submission } from '../../../functions/_lib/store';
import type { D1Database, Env } from '../../../functions/_lib/types';

type JobsEnv = Env & { DB: D1Database };
interface ScheduledController { cron: string; scheduledTime: number }

/** Rows still missing a step that is configured, at least 2 minutes old (the site's own attempt has finished). */
function pendingWhere(env: Env): string | null {
  const parts: string[] = [];
  if (sheetsConfigured(env)) parts.push('sheet_synced_at IS NULL');
  if (telegramConfigured(env)) parts.push('notified_at IS NULL');
  if (emailConfigured(env)) parts.push('emailed_at IS NULL');
  return parts.length ? `(${parts.join(' OR ')})` : null;
}

export async function retry(env: JobsEnv): Promise<string> {
  const where = pendingWhere(env);
  if (!where) return 'retry: nothing configured';
  const cutoff = new Date(Date.now() - 2 * 60 * 1000).toISOString();
  const { results } = await env.DB.prepare(
    `SELECT * FROM submissions WHERE ${where} AND attempts < ? AND received_at < ? ORDER BY received_at LIMIT 25`,
  ).bind(MAX_ATTEMPTS, cutoff).all<Submission>();
  for (const s of results) await syncSubmission(env, s);

  // Tell staff once about anything that has now failed MAX_ATTEMPTS times.
  const stuck = await env.DB.prepare(
    `SELECT id, kind, received_at, last_error FROM submissions WHERE ${where} AND attempts >= ? AND (last_error IS NULL OR last_error NOT LIKE '%alerted%')`,
  ).bind(MAX_ATTEMPTS).all<Pick<Submission, 'id' | 'kind' | 'received_at' | 'last_error'>>();
  if (stuck.results.length) {
    const lines = stuck.results.map((s) => `• ${s.kind} ${s.received_at.slice(0, 16).replace('T', ' ')} UTC, ID ${s.id} (${s.last_error ?? '?'})`);
    await sendTelegram(env, `⚠️ ${stuck.results.length} მოთხოვნა ვერ გადავიდა ცხრილში ${MAX_ATTEMPTS} ცდის შემდეგ. ის შენახულია მონაცემთა ბაზაში.\n${lines.join('\n')}\nსაჭიროა შემოწმება: docs/BACKEND.md → "Stuck requests".`);
    await env.DB.batch(stuck.results.map((s) =>
      env.DB.prepare("UPDATE submissions SET last_error = COALESCE(last_error, '') || ',alerted' WHERE id = ?").bind(s.id)));
  }
  return `retry: ${results.length} tried, ${stuck.results.length} stuck`;
}

export async function purge(env: JobsEnv): Promise<string> {
  const now = nowIso();
  const week = new Date(Date.now() - 7 * 86400e3).toISOString();
  const month = new Date(Date.now() - 30 * 86400e3).toISOString();
  const [a, b, c] = await env.DB.batch([
    env.DB.prepare('DELETE FROM submissions WHERE purge_after < ?').bind(now),
    env.DB.prepare("DELETE FROM subscribers WHERE status = 'pending' AND created_at < ?").bind(week),
    env.DB.prepare("DELETE FROM subscribers WHERE status = 'unsubscribed' AND unsubscribed_at < ?").bind(month),
  ]);
  return `purge: ${a.meta.changes ?? 0} requests, ${b.meta.changes ?? 0} unconfirmed, ${c.meta.changes ?? 0} unsubscribed`;
}

export async function weekly(env: JobsEnv): Promise<string> {
  const since = new Date(Date.now() - 7 * 86400e3).toISOString();
  const counts = await env.DB.prepare('SELECT kind, COUNT(*) AS n FROM submissions WHERE received_at >= ? GROUP BY kind').bind(since).all<{ kind: string; n: number }>();
  const n = (k: string) => counts.results.find((r) => r.kind === k)?.n ?? 0;
  const where = pendingWhere(env);
  const stuck = where ? (await env.DB.prepare(`SELECT COUNT(*) AS n FROM submissions WHERE ${where}`).first<{ n: number }>())?.n ?? 0 : 0;
  const subs = (await env.DB.prepare("SELECT COUNT(*) AS n FROM subscribers WHERE status = 'active'").first<{ n: number }>())?.n ?? 0;
  const text = [
    '📊 საიტის ფორმები, ბოლო 7 დღე',
    `შეხვედრის მოთხოვნა: ${n('lead')}`,
    `კლუბში ჩაწერა: ${n('club')}`,
    `ცხრილში ჯერ არ გადასული: ${stuck}`,
    `ყოველკვირეული წერილის გამომწერი: ${subs}`,
  ].join('\n');
  const button = env.SHEET_URL ? { text: '📋 ცხრილის გახსნა', url: env.SHEET_URL } : undefined;
  return (await sendTelegram(env, text, button)) ? 'weekly: sent' : 'weekly: not sent (Telegram not configured or failed)';
}

export default {
  async scheduled(controller: ScheduledController, env: JobsEnv, ctx: { waitUntil(p: Promise<unknown>): void }) {
    const job = controller.cron === '0 2 * * *' ? purge : controller.cron === '0 5 * * 1' ? weekly : retry;
    ctx.waitUntil(job(env).then((r) => console.log(r)));
  },
  // A plain request does nothing: the jobs only run on schedule.
  async fetch() { return new Response('acton-forms-jobs: scheduled jobs only', { status: 404 }); },
};
