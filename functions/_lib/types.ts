/** Minimal Cloudflare types used by the functions and the jobs Worker (avoids a types dependency). */
export interface D1Result<T = Record<string, unknown>> { results: T[]; success: boolean; meta: { changes?: number } }
export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result>;
}
export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<D1Result[]>;
}

export interface Env {
  /** Form database (Cloudflare D1). Bound in wrangler.toml: acton-forms (live), acton-forms-preview (previews, local). */
  DB?: D1Database;
  /** "production", "preview" or "local" (wrangler.toml). */
  DEPLOY_ENV?: string;
  /** Google Apps Script web app that copies rows into the staff Google Sheet (secret). */
  SHEETS_WEBHOOK_URL?: string;
  SHEETS_WEBHOOK_SECRET?: string;
  /** The Google Sheet's address (secret): the alert button's fallback when the row link is not known. */
  SHEET_URL?: string;
  /** Cloudflare Turnstile secret key. When set, the contact and newsletter forms must pass the check. */
  TURNSTILE_SECRET_KEY?: string;
  /** Telegram bot that posts new requests to the staff group. */
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
  /**
   * Staff who get an email for every new request: comma-separated addresses (secret, so the list stays out of
   * this public repository). Sent through the Apps Script (MailApp), so the Sheet bridge must be set up.
   */
  STAFF_EMAILS?: string;
  /** "1" = include the phone number in Telegram alerts (off by default: the number stays in the Sheet). */
  TELEGRAM_INCLUDE_PHONE?: string;
}

export type Ctx = { request: Request; env: Env; waitUntil: (p: Promise<unknown>) => void };
