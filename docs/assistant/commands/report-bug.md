---
name: report-bug
ka: ხარვეზი
label: "პრობლემის შეტყობინება დეველოპერებისთვის"
description: "Report a problem with the site or the assistant to the developers (a GitHub issue)"
argument-hint: "[რა არ მუშაობს]"
group: care
---
Problem: $ARGUMENTS

1. Ask (one question at a time, only what is missing): which page or form, what they did, what they expected, what
   happened, phone or computer. A screenshot helps: in local mode ask them to drop it into `_new-photos`, but don't
   attach screenshots with parents' or children's personal data.
2. Try it yourself if you can (open the page, run `npm run check`). If it is a content mistake you can fix, offer
   to fix it instead (`/შეცვლა`).
3. Write a short issue in English for the developers: title, page/URL, steps, expected, actual, device, mode
   (local/cloud), plus the person's own words in Georgian. No personal data (names, phone numbers, emails).
4. Show them the text in Georgian in two lines and ask for a yes. Then write it to a temp file and run
   `node scripts/assistant/flow.mjs bug "<English title>" --body-file <file>`. Give them the link (or the pre-filled
   link the command prints when GitHub is not signed in here: they press „Submit new issue“).
