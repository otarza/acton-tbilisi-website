---
name: club
ka: კლუბი
label: "კლუბის დამატება ან შეცვლა (დღეები, ასაკი, ფასი, აღწერა)"
description: "Add or change an after-school club (days, ages, price, description, guide)"
argument-hint: "[რომელი კლუბი, რა შევცვალოთ]"
group: content
---
Club change: $ARGUMENTS

Read docs/CONTENT.md, sections `pages/ka/clubs.yaml` and `clubs/ka/<slug>.md`. Start or continue a change
(`flow.mjs begin club-<hint>`). Then:

- **Something shared by every club** (price, time, ages range, phone, how often) → `src/content/pages/ka/clubs.yaml`
  → `facts`. `price` is a number (the sign-up form multiplies it).
- **One club** → `src/content/clubs/ka/<slug>.md` (match the Georgian name in `name:`). Weekdays are
  `days: [0, 2]` (0 = Monday … 4 = Friday). A group still being formed: `status: forming` and `days: []`.
  A club guide: `guide: { name, bio }` with a bio approved by that person.
- **New club** → copy the closest existing club file to a new latin slug, change every field, pick an unused
  `order`, a `category` (create | tech | bizsport) and a colour pair with at least 4.5:1 contrast; ask for a photo
  (`/ფოტო`). Unconfirmed parts: `draftDetails: true` or `placeholder: true`, never invented facts.
- **Club stops** → ask first: remove it, or keep it as `status: forming`? Removing deletes its page; say so.

Tiles on the homepage, the list, the weekly schedule, the sign-up form and `/clubs/<slug>` update by themselves.
If a fact confirms something on the clubs FAQ (`faq.pending` in clubs.yaml), move it to `faq/ka/` (`/ხშირი-კითხვა`).
Run `npm run check`, show `/clubs` or `/clubs/<slug>` (PLAYBOOK section 6) and offer to send it (`/გაგზავნა`).
