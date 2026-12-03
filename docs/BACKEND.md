# Backend: forms, votes, newsletter

```
browser ─POST /api/lead──────▶ Pages Function ──1. insert──▶ D1 "acton-forms" (EU)   record of every form
  (Turnstile                   (functions/api)  2. reply ok to the parent
   on contact                                   3. in the background:
   + newsletter                                    ├─▶ Apps Script ─▶ Google Sheet   staff view: Status, Notes
   forms)                                          └─▶ Telegram bot ─▶ staff group   short alert
        ─POST /api/subscribe──▶  D1 "subscribers" (pending) ─▶ Apps Script emails the confirm link
        ─GET  /api/confirm────▶  active ─▶ Sheet tab "Subscribers" (with unsubscribe link)
        ─/api/unsubscribe─────▶  unsubscribed ─▶ Sheet status updated
        ─POST /api/vote, /api/feedback, GET /api/votes ─▶ D1 only (anonymous)

acton-forms-jobs Worker (cron, workers/jobs) ──▶ same D1:
   every 10 min   retry the Sheet copy / staff email / Telegram alert where it did not go through (5 tries, then one alert)
   02:00 UTC      delete requests past their retention date, unconfirmed sign-ups (7 days), unsubscribed (30 days)
   Mon 05:00 UTC  weekly summary to the staff group (09:00 Tbilisi)
```

The database is written **first**. If the Google Sheet or Telegram is down or not set up yet, the parent still
gets "thank you" truthfully: the request is saved and is copied later. The live site never fakes success:
without its database it answers with an error (and the form shows the school's phone number).

## Why this setup
Everything runs on free tiers with no Google Cloud billing account. Cloudflare D1 (5 GB, 100,000 rows written a
day on the free plan; since 2026-09 the free plan stops at its limit instead of charging) lives in the same
Cloudflare account and deploy as the site. The Google Sheet stays because that is where staff follow up.
Google Cloud (Firestore, Cloud Run) would need a billing account, service-account keys and a second cloud.
Plan and research: https://claude.ai/artifact/QBc2EEWcYbUmqVMgUaZWfS (private, ask Otar).

| Piece | Where | Free limit that matters |
| --- | --- | --- |
| Form API | `functions/api/*.ts` (Pages Functions) | 100,000 requests/day |
| Database | D1 `acton-forms` (live), `acton-forms-preview` (previews, local) | 100,000 rows written/day, 5 GB |
| Staff Sheet + emails | `google/apps-script/Code.gs` | ~20,000 calls/day; MailApp 100 emails/day (Gmail) or 1,500 (Workspace) |
| Alerts | Telegram Bot API | free |
| Spam check | Cloudflare Turnstile | free |
| Scheduled jobs | `workers/jobs` Worker, 3 cron triggers | free plan allows 5 crons |

## What is collected (privacy)
- **Book a meeting** (`LeadForm`, `/api/lead`): parent name, phone, child's age, optional preferred time, which form,
  which page. **No child name.** Consent checkbox required.
- **Club sign-up** (`/clubs#join`, `/api/lead` with `type: "club"`): chosen clubs, parent name, phone, child's age
  (5–17), our school / other school. **No child name.** Consent checkbox required.
- Both store the consent version and time (`consent_texts` table has the exact wording). **If you change the
  consent sentence in `src/i18n/ui.ts`, add a new version** in a new migration and update `CONSENT` in
  `functions/_lib/store.ts`. The English sentence (`src/i18n/en.ts`) is a translation of the same version
  (`consent_texts.text_en`): change both languages together.
- **Language:** every request and subscriber records the page language (`lang`: `ka` / `en`, migration
  `0004_language.sql`). Staff alerts stay in Georgian and add "🇬🇧 შევსებულია საიტის ინგლისურ ვერსიაზე" for
  English pages; the Sheet gets a "Language" column (Apps Script version with `languageName`); English
  subscribers get the English confirmation email. Until 0004 is applied, forms still save (without `lang`).
- **Weekly email** (`/api/subscribe`, hidden on the site until the school sends it): email only, consent checkbox,
  double opt-in. Every weekly email must include the subscriber's **Unsubscribe link** (a column in the Sheet).
- **Votes and "was this helpful"**: question/article and the answer only. Anonymous.
- Staff emails (to the `STAFF_EMAILS` list) carry the full request, including the phone number, because staff
  call back from them.
- Telegram alerts carry the parent's first name and phone number (as `+995…`, so staff can tap to call), the child's
  age and, for clubs, the chosen clubs. The group must stay private to the staff who follow up.
- Turnstile sends the visitor's IP to Cloudflare for the check only; we never store IPs.
- Retention: meeting and club requests are deleted **12 months** after they arrive (`RETENTION_MONTHS` in
  `store.ts`, and the same number in the Apps Script property). Keep `/privacy` (`src/content/pages/ka/privacy.yaml`)
  in sync when any of this changes.

## Setup (once)

### 1. Database (done 2026-12-03)
`acton-forms` and `acton-forms-preview` exist in the EU jurisdiction and are bound as `DB` in `wrangler.toml`.
After adding a migration file in `migrations/`: `npm run db:migrate` (both remote databases).

### 2. Google Sheet (staff view, ~10 minutes)
1. In the school's Google account create a Google Sheet, e.g. **"Acton website – forms"**.
2. In the sheet: **Extensions → Apps Script**. Delete the sample code, paste `google/apps-script/Code.gs`, save.
3. Choose `setup` in the function list and press **Run ▶** (authorise when asked). It creates the tabs
   (Leads, Club signups, Subscribers), a random `SECRET` in Script properties (also printed in the execution
   log) and the nightly clean-up. Optional script property: `RETENTION_MONTHS` (default 12).
   (The old `NOTIFY_EMAIL` property is no longer used: see "Staff emails".)
4. **Deploy → New deployment → Web app**. Execute as **Me**, Who has access **Anyone** → Deploy → authorise →
   copy the **Web app URL**.
5. Add the two secrets to the site (Production only):
   ```
   npx wrangler pages secret put SHEETS_WEBHOOK_URL --project-name acton-tbilisi-website
   npx wrangler pages secret put SHEETS_WEBHOOK_SECRET --project-name acton-tbilisi-website
   ```
   Also set `SHEET_URL` (the Sheet's address) the same way: Telegram alerts get a "📋 ცხრილში ნახვა" button that opens
   the request's own row (the script returns that link), and fall back to the Sheet when the row is not known yet.

When you change `Code.gs`, use **Deploy → Manage deployments → Edit → New version** so the URL stays the same.
Columns are matched by header name, so staff may add columns; don't rename the existing headers.

### 3. Staff emails (~2 minutes, after step 2)
Every new meeting request and club sign-up is emailed right away to each address on the list. The list is a
secret, not a file, because this repository is public:
```
npx wrangler pages secret put STAFF_EMAILS --project-name acton-tbilisi-website
#   e.g.  admin@school.ge, director@school.ge      (comma separated, at most 20)
```
Set the same secret on the jobs Worker (step 6) so failed emails are retried. To change the list, run the command
again with the full new list (it replaces the old one) and redeploy, or edit it in Cloudflare dashboard → Workers &
Pages → acton-tbilisi-website → Settings → Variables and secrets.
The emails go out from the Google account that owns the Apps Script, through MailApp. Its daily limit counts each
recipient: about 100 a day on a plain Gmail account, 1,500 on Google Workspace (5 staff × 20 requests = 100).

### 4. Telegram alerts (~5 minutes)
1. In Telegram, talk to **@BotFather** → `/newbot` → copy the token.
2. Create a group with the staff who follow up, add the bot, send any message in the group.
3. Open `https://api.telegram.org/bot<token>/getUpdates` and copy the group's `chat.id` (a negative number).
4. `npx wrangler pages secret put TELEGRAM_BOT_TOKEN --project-name acton-tbilisi-website` and the same for
   `TELEGRAM_CHAT_ID`.

### 5. Turnstile spam check (~3 minutes)
1. Cloudflare dashboard → **Turnstile → Add widget**: hostnames `actonsaburtalo.edu.ge` and
   `acton-tbilisi-website.pages.dev`, mode **Managed**.
2. Put the **site key** (public) in `src/content/settings/ka.yaml` → `turnstileSiteKey`.
3. `npx wrangler pages secret put TURNSTILE_SECRET_KEY --project-name acton-tbilisi-website` with the secret key.
   Order matters: publish the site key first (or at the same time). The server only demands the check when the
   secret is set. If Cloudflare's check service is unreachable, the request is let through rather than lost.

### 6. Jobs Worker
```
cd workers/jobs
npx wrangler secret put SHEETS_WEBHOOK_URL      # same values as the site
npx wrangler secret put SHEETS_WEBHOOK_SECRET
npx wrangler secret put TELEGRAM_BOT_TOKEN
npx wrangler secret put TELEGRAM_CHAT_ID
npx wrangler secret put STAFF_EMAILS
npx wrangler secret put SHEET_URL
cd ../.. && npm run deploy:jobs
```
Redeploy with `npm run deploy:jobs` whenever `workers/jobs/` or `functions/_lib/` changes (Pages does not deploy it).

## Previews and local testing
- **Previews** (branches and pull requests, including forks) use `acton-forms-preview` and have **no** Sheet,
  staff email, Telegram or Turnstile secrets: previews can run code from outside contributors. Submissions there are saved
  in the preview database only. Don't enter real families' data on a preview.
- **Local:** `npm run dev:full` → http://localhost:8788. It creates a local copy of the preview database under
  `.wrangler/`. Copy `.dev.vars.example` to `.dev.vars` to try the Sheet, Telegram or the Turnstile test keys.
  Look at local rows: `npx wrangler d1 execute acton-forms-preview --local --command "SELECT * FROM submissions"`.

## Everyday operations
- **Read the live data:** the Sheet. Directly from the database:
  `npx wrangler d1 execute acton-forms --remote --env production --command "SELECT received_at, kind, parent_name, phone FROM submissions ORDER BY received_at DESC LIMIT 20"`.
- **Stuck requests** (a Telegram ⚠️ message): the request is in D1 but did not reach the Sheet after 5 tries.
  Check that the Apps Script deployment works and its `SECRET` matches, then reset them so the jobs Worker tries again:
  `... --command "UPDATE submissions SET attempts = 0, last_error = NULL WHERE sheet_synced_at IS NULL"`.
- **Someone asks to be deleted:** delete the row in the Sheet and in D1
  (`DELETE FROM submissions WHERE phone = '…'`, or `DELETE FROM subscribers WHERE email = '…'`).
- **Weekly email:** filter the Sheet's "Subscribers" tab on Status = subscribed and use each row's
  Unsubscribe link in the email.
- **Backups:** D1 Time Travel restores to any minute of the last 7 days
  (`npx wrangler d1 time-travel restore acton-forms --env production --timestamp=<ISO time>`). The Sheet is a second
  copy with its own version history. Monthly, export the database to the school's Google Drive:
  `npx wrangler d1 export acton-forms --remote --env production --output acton-forms-YYYY-MM.sql`. Never commit exports.

## Limits
Votes are de-duplicated per browser (localStorage), not per person: fine for a fun poll, not for decisions.
The 5-minute edge cache on `/api/votes` is cleared for that question when someone votes.
