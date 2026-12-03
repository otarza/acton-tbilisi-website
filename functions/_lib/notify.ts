/**
 * Staff alerts: a Telegram group (TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID) and emails to the STAFF_EMAILS list
 * (sent by the Apps Script's MailApp). See docs/BACKEND.md.
 */
import { callSheets, sheetsConfigured } from './sheets';
import type { Env } from './types';

/** The STAFF_EMAILS list: comma, semicolon or space separated; invalid entries dropped; at most 20. */
export const staffEmails = (env: Env): string[] =>
  (env.STAFF_EMAILS ?? '').split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)).slice(0, 20);

export const emailConfigured = (env: Env) => sheetsConfigured(env) && staffEmails(env).length > 0;

export async function sendStaffEmail(env: Env, subject: string, body: string): Promise<boolean> {
  if (!emailConfigured(env)) return false;
  const r = await callSheets(env, { type: 'notify-email', to: staffEmails(env), subject, body });
  return r.ok && !r.mock;
}

export const telegramConfigured = (env: Env) => !!(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID);

/** Send a message; `button` adds one tap-to-open link under it (e.g. the request's row in the Sheet). */
export async function sendTelegram(env: Env, text: string, button?: { text: string; url: string }): Promise<boolean> {
  if (!telegramConfigured(env)) return false;
  const markup = button && /^https:\/\//.test(button.url) ? { reply_markup: { inline_keyboard: [[button]] } } : {};
  try {
    const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, disable_web_page_preview: true, ...markup }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
