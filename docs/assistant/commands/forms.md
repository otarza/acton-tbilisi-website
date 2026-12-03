---
name: forms
ka: ფორმები
label: "მუშაობს თუ არა საიტის ფორმები (განაცხადი, კლუბი, ხმის მიცემა)"
description: "Check that the live site's forms work, and where requests go"
group: care
---
Run `node scripts/assistant/flow.mjs forms` (read-only: it asks the live site, it never sends a test form).
If the person is Otar or says they are signed in to the school's Cloudflare account, add `--counts` (request counts
for the last 7 days, never names or phone numbers).

Explain in Georgian, using docs/BACKEND.md for where things go: a parent's request is saved in the database first,
then copied to the staff Google Sheet and announced on Telegram (and by email when set up). Requests that did not
reach the Sheet or Telegram are retried every 10 minutes; „NOT delivered“ counts mean they are safe in the database.

- All OK → say so in one line; staff follow up in the Google Sheet.
- A problem → say what it is in one sentence, and offer to report it (`/ხარვეზი`) or to tell Otar.
- Never submit a form on the live site to test it (it would message the staff). On preview links and locally forms
  don't send anything; that is expected. Never print or copy parents' names or phone numbers into the chat.
$ARGUMENTS
