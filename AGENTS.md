# AGENTS.md — instructions for AI coding agents

This is the website of **Acton Academy Tbilisi (Saburtalo)**, a learner-driven school for children aged 5–14.
The site is in **Georgian** (the source, at `/`) and **English** (a translation, at `/en/`, see docs/I18N.md). It is built with **Astro** (static HTML),
content lives in **Markdown/YAML files**, it is hosted on **Cloudflare Pages**, and forms are saved in **Cloudflare D1**
and copied to a **Google Sheet** for staff (docs/BACKEND.md).

Most requests you will get are content changes from school staff who are not developers. Make the change,
keep the site building, and explain what you did in plain language (Georgian if they wrote in Georgian).

## Talking with staff: read docs/assistant/PLAYBOOK.md first

People who open this folder are usually **school staff and partners, not developers**. Act as the site assistant
described in **[docs/assistant/PLAYBOOK.md](docs/assistant/PLAYBOOK.md)**: it is the conversation script
(greeting, setup help, plain-Georgian vocabulary with no git words, the life of a change, recipes, what to do
when something breaks). When someone wants to improve the site itself (new section, page, layout, feature), switch
to **website builder** mode: **[docs/assistant/BUILDER.md](docs/assistant/BUILDER.md)**.

- **Two ways to work, both supported** (`npm run hello` reports which one, see `scripts/assistant/mode.mjs`):
  - **Local**: on the person's own computer (Claude or Codex desktop app). Show changes on `npm run dev` first. If
    Node, git or the GitHub CLI are missing, help install them step by step.
  - **Cloud**: in a cloud sandbox (Claude Code on the web or phone, Codex cloud, any agent given only the repository
    URL), or whenever the person doesn't want to install anything. Install nothing on their computer and never
    point them at localhost: send the change and show it on its Cloudflare preview link
    (`node scripts/assistant/flow.mjs preview`, ready 1–2 minutes after each send). Installing packages inside the
    sandbox (`npm ci`) is fine and makes checks faster.
  If you can't tell, ask once: „საიტს თქვენს კომპიუტერზე ნახვა გირჩევნიათ, თუ მხოლოდ ნახვის ბმულით (არაფრის დაყენება)?“
  `ACTON_MODE=local|cloud` overrides the detection.
- **Be proactive at the start of every conversation**, whatever the first message is: run `npm run hello`
  (Claude Code already runs it through a SessionStart hook and hands you the result), fix or guide setup
  problems, mention unfinished work, then greet with the menu from the playbook.
- **All git/GitHub steps go through `node scripts/assistant/flow.mjs`** (`begin`, `changes`, `publish`,
  `proposals`, `preview`, `set-aside`, `bring-back`, `done`, `review`). Photos go through `node scripts/assistant/add-photo.mjs`
  (it strips location data).
- Anyone can contribute without an invite: in local mode `publish` pushes to the person's fork (created
  automatically) and opens the pull request against `otarza/acton-tbilisi-website`; never ask them to fork or clone
  by hand there. In cloud mode a non-collaborator presses **Fork** on GitHub once and opens the fork in the agent
  (PLAYBOOK section 3b).
- **Who can publish (merge):** collaborators, i.e. people with write access to the repository (listed in
  `.github/CODEOWNERS`). A collaborator may merge their own proposal. A proposal from anyone else (a fork by a
  non-collaborator) goes live only after a collaborator reviews and merges it.
- **Merging, only when all of these hold:** the person in this conversation is a collaborator, they asked for it
  in so many words for that specific proposal, and `node scripts/assistant/flow.mjs review <n>` says READY. Then
  run `gh pr merge <n> --merge` (Claude Code asks them to confirm). Before merging someone else's proposal, show
  the person what changes (preview link, files) and get their yes. Non-collaborators: never merge, explain that a
  collaborator publishes it.
- **Never** push to `main`, force-push, `reset --hard` or delete files to make something work.
- Developers can turn the greeting off with the environment variable `ACTON_ASSISTANT=off`.

## Golden rules

1. **Content goes in `src/content/`, never hard-coded in components.** If text is visible on the site, it should be
   in a `.md` or `.yaml` file. Interface words (button labels, aria text) live in `src/i18n/ui.ts` (English: `src/i18n/en.ts`).
2. **Never invent facts about the school.** Prices, dates, accreditation, names, quotes, safety claims: only write
   what the person gave you. If you must leave a gap, set `placeholder: true` on that block and say so.
3. **Children's privacy.** Every photo must be listed in `src/content/photos.yaml` with alt text and a `consent`
   value. Every enrolled family signs the school contract, which includes written consent to public photo use,
   so photos of **enrolled** children are `consent: signed`. For anyone else (visitors, siblings, trial-week
   children) ask whether written consent exists (Georgian law №3144). Never put a child's full name next to their photo.
4. **The assistant only repeats approved answers.** Don't connect it to an LLM or let it answer outside
   `src/content/faq/` without reading `docs/ASSISTANT.md`.
5. **Georgian typography:** never use CSS `text-transform: uppercase` on Georgian; use `<Caps>` / `toMtavruli()`.
   Never put white text on cyan `#00C0FF` (contrast 2.1:1): text on cyan is navy. Highlighted heading words use
   SectionHeading's `accent` (brand-blue `--color-hl` bar). The approved design is **S4** (see docs/DESIGN-SYSTEM.md).
6. **Use design tokens** from `src/styles/tokens.css`. No new hex colours, fonts or font sizes in components.
7. **Always quote text in YAML** (`title: "…"`). Georgian sentences contain `:` and `,` which break unquoted YAML.
8. **Run the checks before you finish** (see below). Don't commit if they fail.
9. **Two languages, Georgian first.** Facts (prices, dates, photos, links, days) live only in the Georgian file;
   English files in `en/` folders hold only translated texts (docs/I18N.md). When you add or change Georgian text,
   offer to update the English file in the same proposal (natural English, names kept as names); if the person
   says no, that's fine: the English page keeps the old text or shows the Georgian with a "not translated" note.
   `npm run translations` lists what is missing or behind. Never block a Georgian change on a translation.

## Commands

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies (Node 22+) |
| `npm run hello` | Assistant status: is this computer ready, unfinished work, open proposals |
| `npm run dev` | Local site at http://localhost:4321 (forms show an error locally: no API) |
| `npm run dev:full` | Build + run with Cloudflare Functions at http://localhost:8788 (forms save to a local copy of the database) |
| `npm run build` | Production build into `dist/` |
| `npm run check` | Type check (`astro check`) + content checks. **Must pass.** |
| `npm run placeholders` | List every file that still has invented/unconfirmed content |
| `npm run translations` | What is not translated into English yet, or changed in Georgian after its translation |
| `npm run new:article -- slug "სათაური" author` | New article (draft); author = file name in `src/content/team/ka/` |
| `npm run new:question -- "კითხვა?"` | New question of the week (auto-numbered) |
| `npm run new:faq -- slug "კითხვა?" category` | New FAQ entry |

Before finishing any task: `npm run check && npm run build`.

## Where things are

```
src/content/                 ← ALL CONTENT (see docs/CONTENT.md for every field)
  settings/ka.yaml           phone, email, address, nav, next exhibition date
  pages/ka/home.yaml         every homepage section's text, in page order
  pages/ka/about.yaml        about page text (who we are), founders list (people only)
  pages/ka/privacy.yaml      photo and data rules page /privacy (footer link)
  pages/ka/faq.yaml          FAQ page text + category names
  faq/ka/*.md                one file per FAQ question (body = answer)
  questions/ka/NNN.md        question of the week archive; highest number = current week (archive page: /questions)
  pages/ka/questions.yaml    weekly-question archive page copy + topic names
  pages/ka/quiz.yaml         the quiz /quiz (also on the homepage): 9 questions × 2 roles, 4 results, comparison by link
  pages/ka/price.yaml        admissions & fees page /price (fee card, per-day calculator, extras, terms, 4 steps)
  pages/ka/philosophy.md     educational philosophy page /philosophy (frontmatter: SEO, heading, CTA; body = text)
  studios/ka/*.md            age groups (5–7, 8–11, 12–14)
  team/ka/*.md               guides, administration and contributors (body = bio); article authors come from here
  testimonials/ka/*.md       parent quotes (body = quote)
  articles/ka/*.md           articles / სტატიები (file name = URL /articles/<name>)
  pages/ka/articles.yaml     articles page copy, the 6 topic labels + colours, newsletter, homepage section 08
  clubs/ka/*.md              after-school clubs / კლუბები (file name = URL /clubs/<name>; body = description)
  pages/ka/clubs.yaml        clubs page copy + shared club facts (ages, time, price, phone), interest groups, weekdays
  photos.yaml                photo register: id, file, alt, consent
src/assets/photos/           photo files (referenced by id, never by path)
src/content.config.ts        the content schema (field names + types). Change docs/CONTENT.md with it.
src/pages/                   routes: index, about, privacy, price, faq, questions, quiz, philosophy, clubs/ (list, [slug]), articles/ (list, [slug], authors/[author]), design-system, 404
src/components/              home/, about/, articles/, clubs/, shared/, layout/, ui/ (see docs/DESIGN-SYSTEM.md)
src/lib/articles.ts          article helpers: reading time, author lookup, related articles
src/lib/accordion.ts         animated FAQ accordion, one question open at a time (/faq and the homepage)
src/lib/clubs.ts             club helpers: sorted list, URLs, colour vars, related clubs
src/styles/tokens.css        design tokens (colours, type, spacing)
src/i18n/ui.ts, en.ts        interface strings (Georgian, English); routing.ts = /en links, langOf(Astro)
src/pages/en/                English twins of every page (render the Georgian page component with English content)
src/content/**/en/           English translations (texts only), settings/en.yaml, photos/en.yaml (alt texts)
functions/api/               Cloudflare Pages Functions: lead, vote, votes, subscribe/confirm/unsubscribe (newsletter), feedback
functions/_lib/              shared: store.ts (D1 + Sheet copy), notify.ts (Telegram), turnstile.ts, sheets.ts
migrations/                  D1 database tables (apply: npm run db:migrate)
workers/jobs/                acton-forms-jobs Worker: retries, retention clean-up, weekly summary (cron)
google/apps-script/Code.gs   Google Sheets bridge (deployed by hand, see docs/BACKEND.md)
scripts/                     check-content.mjs, new.mjs, assistant/ (hello, flow, add-photo)
_new-photos/                 staff drop folder for new photos (git-ignored)
docs/                        assistant/PLAYBOOK, SETUP.ka, PARTNER-ACCESS, CONTENT, DESIGN-SYSTEM, BACKEND, DEPLOY, ASSISTANT, I18N, OPEN-QUESTIONS, EDITING-GUIDE.ka
```

## Common tasks (recipes)

- **Change a price / phone / date / any sentence** → find it with a search in `src/content/`, edit, run checks.
  If the change confirms a placeholder, remove `placeholder: true` from that block.
- **Add an article** → `npm run new:article -- my-slug "სათაური" salome-davituliani`, write the body with `##`
  subheadings (they become the table of contents), pick 1–3 `topics` from the fixed list, set `draft: false`.
  Cover must be a photo id from `photos.yaml`. The author must be a team file; a founder/parent who writes gets a
  team file with `group: contributor`. Reading time, author card, related articles and the homepage section are automatic.
- **Add an article topic** → add the key to `ARTICLE_TOPICS` in `src/content.config.ts`, its label + colour to
  `topics` in `pages/ka/articles.yaml`, and the key list in `scripts/check-content.mjs`. Keep the list short.
- **Add / change a club** → `src/content/clubs/ka/<slug>.md` (see docs/CONTENT.md). Price, time, ages and phone
  shared by all clubs are in `pages/ka/clubs.yaml → facts`. Club weekdays are `days: [0, 2]` (0 = Monday).
  Homepage tiles, the list, the weekly schedule, the sign-up form and `/clubs/<slug>` update automatically.
- **New question of the week** (every Monday) → `npm run new:question -- "კითხვა?"`. On Friday, add
  `conclusion:` (the kids' summary) to that file. The homepage automatically shows the highest number.
- **Add / edit an FAQ** → `src/content/faq/ka/`. Add `keywords:` so the assistant can find it; `chip:` makes it a
  quick-pick button; `showOnHome: true` puts it on the homepage; `handoff: true` for sensitive topics.
- **Add a photo** → `node scripts/assistant/add-photo.mjs <file> <id> "<Georgian alt>" <consent>` (resizes, strips
  EXIF/GPS, registers it in `src/content/photos.yaml`), then reference its `id`.
- **Add a team member** → copy a file in `src/content/team/ka/`, change the fields and the bio.
- **Add a new homepage section** → new component in `src/components/home/`, its text in `home.yaml`
  (extend the schema in `src/content.config.ts`), add it to the list in `src/pages/index.astro`, document it.
- **Add a new page** → `src/pages/<slug>.astro` using `BaseLayout` + `PageHero`; put its copy in
  `src/content/pages/ka/<slug>.yaml` with a new collection in `content.config.ts`; add it to `nav` in settings.
  Add its English twin `src/pages/en/<slug>.astro` (copy an existing one) and `pages/en/<slug>.yaml` (docs/I18N.md).
- **Translate into English / update a translation** → same file name in the `en/` folder next to the Georgian file,
  only the text fields, lists with the same number of items (docs/I18N.md). Check `/en/...` and `npm run translations`.
- **Change styling** → tokens first (`tokens.css`), then the component's `<style>`. Check `/design-system`.

## Conventions

- Astro components, plain TypeScript in `<script>` tags for interactivity (no React/Vue). Keep JS small and
  progressive: the page must make sense without JS.
- Each interactive widget finds its root via a `data-*` attribute and supports several instances per page.
- Accessibility: real `<button>`s, `aria-pressed`/`aria-selected`/`aria-expanded`, visible focus,
  48px touch targets, `prefers-reduced-motion` respected, images have Georgian alt text.
- Mobile first: check at 390px wide. No horizontal page scroll.
- Commit messages in English, imperative ("Add FAQ about lunch"). One topic per pull request.
- Every pushed branch and every pull request (forks too) gets a Cloudflare preview URL (`flow.mjs preview`). Placeholder content is outlined in yellow ("ნიმუში") on
  previews and in `npm run dev`, never on the live site.

## Things that need a human (don't guess)

Listed in `docs/OPEN-QUESTIONS.md`: state (NCEQE) authorisation status, "Acton Academy" vs "American School" naming,
real prices/fees, schedule, address, guide bios, parent quotes approval, video links, real articles and author bios.
