/** Cloudflare Turnstile check. Only enforced when TURNSTILE_SECRET_KEY is set (see docs/BACKEND.md). */
import type { Env } from './types';

export async function passesTurnstile(env: Env, request: Request, token: unknown): Promise<boolean> {
  if (!env.TURNSTILE_SECRET_KEY) return true;
  const t = String(token ?? '');
  if (!t || t.length > 2048) return false;
  const form = new FormData();
  form.append('secret', env.TURNSTILE_SECRET_KEY);
  form.append('response', t);
  const ip = request.headers.get('cf-connecting-ip');
  if (ip) form.append('remoteip', ip); // sent to Cloudflare only for the check, never stored
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
    const data = (await res.json()) as { success?: boolean };
    return !!data.success;
  } catch {
    return true; // Cloudflare unreachable: losing a parent's request is worse than letting one spam message through
  }
}
