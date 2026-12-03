---
name: add-faq
ka: ხშირი-კითხვა
label: "ხშირი კითხვის (FAQ) დამატება, რასაც საიტის ასისტენტიც პასუხობს"
description: "Add or update a frequently asked question (also feeds the site assistant)"
argument-hint: "[კითხვა და პასუხი]"
group: content
---
FAQ task: $ARGUMENTS

1. Start or continue a change (`flow.mjs begin faq-<hint>`). Search `src/content/faq/ka/` first; update an
   existing entry instead of duplicating.
2. New entry: `npm run new:faq -- <slug> "<question>" <category>`
   (status | learning | progress | daily | enrollment | clubs).
3. Answer only with facts the person gave. Add 3–6 `keywords:` parents might type (Georgian word stems).
   Set `handoff: true` if the topic is sensitive (special needs, complaints, legal status).
   `chip: true` makes it a quick-pick button; `showOnHome: true` puts it on the homepage.
4. If the answer confirms a placeholder, remove `placeholder: true`.
5. Run `npm run check`, show `/faq` (PLAYBOOK section 6) and offer to send it (`/გაგზავნა`).
