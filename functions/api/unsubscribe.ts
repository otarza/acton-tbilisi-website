/**
 * /api/unsubscribe?token=… — the link at the bottom of every weekly email.
 * GET shows a button (so email link scanners can't unsubscribe anyone); POST unsubscribes
 * (also the one-click "List-Unsubscribe-Post" that mail apps send).
 */
import { callSheets, messagePage, nowIso, safeCell, type Ctx } from '../_lib/sheets';

const tokenOf = (request: Request) => new URL(request.url).searchParams.get('token') ?? '';
const valid = (t: string) => /^[\w-]{20,64}$/.test(t);

export const onRequestGet = async ({ request }: Ctx) => {
  const token = tokenOf(request);
  if (!valid(token)) return messagePage('ბმული არასწორია', 'ეს ბმული არ მუშაობს. მოგვწერეთ და გამოწერას ჩვენ გავაუქმებთ.', '', 400);
  return messagePage('გამოწერის გაუქმება', 'აღარ გსურთ ყოველკვირეული წერილი? დააჭირეთ ღილაკს.',
    `<form method="post" action="/api/unsubscribe?token=${token}"><button type="submit">გაუქმება</button></form>`);
};

export const onRequestPost = async ({ request, env, waitUntil }: Ctx) => {
  const token = tokenOf(request);
  if (!env.DB || !valid(token)) return messagePage('ბმული არასწორია', 'ეს ბმული არ მუშაობს. მოგვწერეთ და გამოწერას ჩვენ გავაუქმებთ.', '', 400);
  const sub = await env.DB.prepare('SELECT email, status FROM subscribers WHERE token = ?').bind(token).first<{ email: string; status: string }>();
  if (sub && sub.status !== 'unsubscribed') {
    await env.DB.prepare("UPDATE subscribers SET status = 'unsubscribed', unsubscribed_at = ? WHERE token = ?").bind(nowIso(), token).run();
    waitUntil(callSheets(env, { type: 'unsubscribe', email: safeCell(sub.email) }));
  }
  return messagePage('გამოწერა გაუქმებულია', 'აღარ მიიღებთ ყოველკვირეულ წერილს. თუ შეცდომით მოხდა, ხელახლა გამოიწერეთ სტატიების გვერდიდან.');
};
