/**
 * /api/unsubscribe?token=…[&lang=en] — the link at the bottom of every weekly email.
 * GET shows a button (so email link scanners can't unsubscribe anyone); POST unsubscribes
 * (also the one-click "List-Unsubscribe-Post" that mail apps send).
 */
import { callSheets, linkLang, messagePage, nowIso, safeCell, type Ctx } from '../_lib/sheets';

const tokenOf = (request: Request) => new URL(request.url).searchParams.get('token') ?? '';
const valid = (t: string) => /^[\w-]{20,64}$/.test(t);

const TEXT = {
  ka: {
    bad: ['ბმული არასწორია', 'ეს ბმული არ მუშაობს. მოგვწერეთ და გამოწერას ჩვენ გავაუქმებთ.'],
    ask: ['გამოწერის გაუქმება', 'აღარ გსურთ ყოველკვირეული წერილი? დააჭირეთ ღილაკს.', 'გაუქმება'],
    done: ['გამოწერა გაუქმებულია', 'აღარ მიიღებთ ყოველკვირეულ წერილს. თუ შეცდომით მოხდა, ხელახლა გამოიწერეთ სტატიების გვერდიდან.'],
  },
  en: {
    bad: ['Invalid link', "This link doesn't work. Write to us and we'll unsubscribe you."],
    ask: ['Unsubscribe', "Don't want the weekly email any more? Press the button.", 'Unsubscribe'],
    done: ['Unsubscribed', "You won't get the weekly email any more. If this was a mistake, subscribe again from the articles page."],
  },
} as const;

export const onRequestGet = async ({ request }: Ctx) => {
  const lang = linkLang(request);
  const t = TEXT[lang];
  const token = tokenOf(request);
  if (!valid(token)) return messagePage(t.bad[0], t.bad[1], '', 400, lang);
  return messagePage(t.ask[0], t.ask[1],
    `<form method="post" action="/api/unsubscribe?token=${token}${lang === 'en' ? '&lang=en' : ''}"><button type="submit">${t.ask[2]}</button></form>`, 200, lang);
};

export const onRequestPost = async ({ request, env, waitUntil }: Ctx) => {
  const lang = linkLang(request);
  const t = TEXT[lang];
  const token = tokenOf(request);
  if (!env.DB || !valid(token)) return messagePage(t.bad[0], t.bad[1], '', 400, lang);
  const sub = await env.DB.prepare('SELECT email, status FROM subscribers WHERE token = ?').bind(token).first<{ email: string; status: string }>();
  if (sub && sub.status !== 'unsubscribed') {
    await env.DB.prepare("UPDATE subscribers SET status = 'unsubscribed', unsubscribed_at = ? WHERE token = ?").bind(nowIso(), token).run();
    waitUntil(callSheets(env, { type: 'unsubscribe', email: safeCell(sub.email) }));
  }
  return messagePage(t.done[0], t.done[1], '', 200, lang);
};
