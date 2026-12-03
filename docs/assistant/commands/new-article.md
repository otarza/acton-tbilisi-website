---
name: new-article
ka: სტატია
label: "ახალი სტატია ჩანაწერებიდან, ფოტოებიდან ან Facebook-ის პოსტიდან"
description: "Write a new article from notes, photos or a Facebook post"
argument-hint: "[თემა ან ტექსტი] [ავტორი]"
group: content
---
New article about: $ARGUMENTS

1. Start a change: `node scripts/assistant/flow.mjs begin article-<hint>`. Read docs/CONTENT.md (section "articles").
2. Find the author: a file name in `src/content/team/ka/` (e.g. `salome-davituliani`); list the names in Georgian
   if they didn't say. If the writer is not there yet (a parent, an investor), first add them as a team file with
   `group: contributor` (ask for their role and a one-line bio; never invent one, use `placeholder: true` if missing).
3. Pick a short latin slug (e.g. `ant-quest-2026`) and run
   `npm run new:article -- <slug> "<Georgian title>" <author>`.
4. Fill in: `description` (1–2 sentences), `topics` (1–3 of: method, life, quests, clubs, parents, acton),
   `cover` (an existing photo id from `src/content/photos.yaml`, or add the photo first with `/ფოტო`),
   optional `titleAccent` (words of the title that get the highlight bar) and `summary` (1–4 short points).
5. Write the text in warm, plain Georgian (300–900 words): what happened, what the children learned, one quote if
   given. Use `##` subheadings: each becomes an entry in the table of contents. Do not invent names, numbers or
   quotes that were not provided. Never write a child's full name.
6. Keep `draft: true` unless the person said to publish (to preview, show it with `draft: false` and say so).
7. Run `npm run check`, show it (`/articles/<slug>`, PLAYBOOK section 6) and offer to send it (`/გაგზავნა`).
