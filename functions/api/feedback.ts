/** POST /api/feedback — "was this article helpful? yes/no" → D1 table "feedback" (anonymous). */
import { callSheets, clean, json, nowIso, readJson, sameOrigin, type Ctx } from '../_lib/sheets';

export const onRequestPost = async ({ request, env }: Ctx) => {
  if (!sameOrigin(request)) return json({ ok: false }, 403);
  const body = await readJson(request);
  if (!body) return json({ ok: false }, 400);
  const article = clean(body.article, 120);
  const helpful = body.helpful === true ? 1 : body.helpful === false ? 0 : null;
  if (!/^[a-z0-9-]+$/.test(article) || helpful === null) return json({ ok: false }, 422);
  if (!env.DB) {
    const result = await callSheets(env, { type: 'feedback', article, helpful: helpful ? 'yes' : 'no' });
    return json({ ok: result.ok }, result.ok ? 200 : 502);
  }
  await env.DB.prepare('INSERT INTO feedback (article, helpful, created_at) VALUES (?, ?, ?)').bind(article, helpful, nowIso()).run();
  return json({ ok: true });
};
