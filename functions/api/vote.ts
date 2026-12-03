/** POST /api/vote — one vote on the weekly question → D1 table "votes" (anonymous: question + option only). */
import { callSheets, json, nowIso, readJson, sameOrigin, votesCacheKey, type Ctx } from '../_lib/sheets';

export const onRequestPost = async ({ request, env, waitUntil }: Ctx) => {
  if (!sameOrigin(request)) return json({ ok: false }, 403);
  const body = await readJson(request);
  if (!body) return json({ ok: false }, 400);
  const question = Number(body.question);
  const option = Number(body.option);
  if (!Number.isInteger(question) || question < 1 || question > 9999 || !Number.isInteger(option) || option < 0 || option > 3) {
    return json({ ok: false }, 422);
  }
  if (!env.DB) {
    const result = await callSheets(env, { type: 'vote', question, option });
    return json({ ok: result.ok }, result.ok ? 200 : 502);
  }
  await env.DB.prepare('INSERT INTO votes (question, option, created_at) VALUES (?, ?, ?)').bind(question, option, nowIso()).run();
  // Let the voter see their own vote in the results right away.
  const cache = (caches as unknown as { default: Cache }).default;
  waitUntil(cache.delete(votesCacheKey(request, question)));
  return json({ ok: true });
};
