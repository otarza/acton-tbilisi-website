/** GET /api/confirm?token=… — the link in the confirmation email. Activates the subscription. */
import { callSheets, messagePage, nowIso, safeCell, type Ctx } from '../_lib/sheets';

export const onRequestGet = async ({ request, env, waitUntil }: Ctx) => {
  const token = new URL(request.url).searchParams.get('token') ?? '';
  if (!env.DB || !/^[\w-]{20,64}$/.test(token)) return messagePage('ბმული არასწორია', 'ეს ბმული არ მუშაობს. სცადეთ გამოწერა თავიდან სტატიების გვერდიდან.', '', 400);
  const sub = await env.DB.prepare('SELECT email, status, page FROM subscribers WHERE token = ?').bind(token).first<{ email: string; status: string; page: string | null }>();
  if (!sub) return messagePage('ბმული ვადაგასულია', 'ეს ბმული აღარ მუშაობს. სცადეთ გამოწერა თავიდან სტატიების გვერდიდან.', '', 404);
  if (sub.status !== 'active') {
    await env.DB.prepare("UPDATE subscribers SET status = 'active', confirmed_at = ?, unsubscribed_at = NULL WHERE token = ?").bind(nowIso(), token).run();
    const origin = new URL(request.url).origin;
    waitUntil(callSheets(env, { type: 'subscribe', email: safeCell(sub.email), page: sub.page ?? '', unsubscribeUrl: `${origin}/api/unsubscribe?token=${token}` }));
  }
  return messagePage('გამოწერა დადასტურებულია', 'გმადლობთ! წერილს კვირაში ერთხელ მიიღებთ. ყოველ წერილში იქნება გამოწერის გაუქმების ბმული.');
};
