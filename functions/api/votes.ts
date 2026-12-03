/** GET /api/votes?q=24 — vote counts for a weekly question from D1, cached at the edge for 5 minutes. */
import { callSheets, json, votesCacheKey, type Ctx } from '../_lib/sheets';

export const onRequestGet = async ({ request, env, waitUntil }: Ctx) => {
  const q = Number(new URL(request.url).searchParams.get('q'));
  if (!Number.isInteger(q) || q < 1) return json({ counts: [] }, 400);

  const cache = (caches as unknown as { default: Cache }).default;
  const key = votesCacheKey(request, q);
  const hit = await cache.match(key);
  if (hit) return hit;

  let counts: number[];
  if (env.DB) {
    const { results } = await env.DB.prepare('SELECT option, COUNT(*) AS n FROM votes WHERE question = ? GROUP BY option').bind(q).all<{ option: number; n: number }>();
    counts = [0, 0, 0, 0];
    for (const r of results) counts[r.option] = r.n;
  } else {
    const result = await callSheets(env, { type: 'tally', question: q });
    if (!result.ok || result.mock) return json({ counts: [] }, result.mock ? 200 : 502);
    counts = result.data?.counts ?? [];
  }
  const res = json({ counts }, 200, { 'cache-control': 'public, max-age=300' });
  waitUntil(cache.put(key, res.clone()));
  return res;
};
