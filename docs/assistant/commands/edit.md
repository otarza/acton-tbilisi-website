---
name: edit
ka: შეცვლა
label: "ტექსტის, ფასის, თარიღის ან კონტაქტის შეცვლა"
description: "Change any text, price, date or contact detail on the site"
argument-hint: "[რა შევცვალოთ]"
group: content
---
Content change: $ARGUMENTS
(If nothing was said, ask what to change, one question.)

1. Start or continue a change: `node scripts/assistant/flow.mjs begin <short-latin-hint>` (PLAYBOOK section 4).
2. Find where the text lives: search `src/content/` (all visible text is there; interface words in `src/i18n/ui.ts`).
3. Make the smallest edit. Keep YAML values in "double quotes".
4. If the same fact appears in several places (e.g. a price in home.yaml AND faq/ka/price.md), update all of them:
   search for the old value.
5. If the new value is confirmed by the school, remove `placeholder: true` from that block and update
   `docs/OPEN-QUESTIONS.md` if it was listed there.
6. Run `npm run check`, show the change (PLAYBOOK section 6), describe it in words (which page, old → new) and offer
   to send it (`/გაგზავნა`).
