/** GET /api/confirm?token=…[&lang=en] — the link in the confirmation email. Activates the subscription. */
import { callSheets, linkLang, messagePage, nowIso, safeCell, type Ctx } from '../_lib/sheets';

const TEXT = {
  ka: {
    bad: ['ბმული არასწორია', 'ეს ბმული არ მუშაობს. სცადეთ გამოწერა თავიდან სტატიების გვერდიდან.'],
    expired: ['ბმული ვადაგასულია', 'ეს ბმული აღარ მუშაობს. სცადეთ გამოწერა თავიდან სტატიების გვერდიდან.'],
    done: ['გამოწერა დადასტურებულია', 'გმადლობთ! წერილს კვირაში ერთხელ მიიღებთ. ყოველ წერილში იქნება გამოწერის გაუქმების ბმული.'],
  },
  en: {
    bad: ['Invalid link', "This link doesn't work. Try subscribing again from the articles page."],
    expired: ['Link expired', 'This link no longer works. Try subscribing again from the articles page.'],
    done: ['Subscription confirmed', 'Thank you! You will get one email a week. Every email has a link to unsubscribe.'],
  },
} as const;

export const onRequestGet = async ({ request, env, waitUntil }: Ctx) => {
  const lang = linkLang(request);
  const t = TEXT[lang];
  const token = new URL(request.url).searchParams.get('token') ?? '';
  if (!env.DB || !/^[\w-]{20,64}$/.test(token)) return messagePage(t.bad[0], t.bad[1], '', 400, lang);
  const sub = await env.DB.prepare('SELECT email, status, page FROM subscribers WHERE token = ?').bind(token).first<{ email: string; status: string; page: string | null }>();
  if (!sub) return messagePage(t.expired[0], t.expired[1], '', 404, lang);
  if (sub.status !== 'active') {
    await env.DB.prepare("UPDATE subscribers SET status = 'active', confirmed_at = ?, unsubscribed_at = NULL WHERE token = ?").bind(nowIso(), token).run();
    const origin = new URL(request.url).origin;
    const unsubscribeUrl = `${origin}/api/unsubscribe?token=${token}${lang === 'en' ? '&lang=en' : ''}`;
    waitUntil(callSheets(env, { type: 'subscribe', email: safeCell(sub.email), page: sub.page ?? '', unsubscribeUrl }));
  }
  return messagePage(t.done[0], t.done[1], '', 200, lang);
};
