# Content model

All content is in `src/content/<collection>/<locale>/`: `ka` (Georgian, the source) and `en` (English translation:
same file names, texts only; everything else comes from the Georgian file). How translations work: docs/I18N.md.
The schema (field names, types, allowed values) is in `src/content.config.ts`; the build fails with a clear
message if a file doesn't match. Run `npm run check` to validate.

## Shared conventions

| Field / marker | Meaning |
| --- | --- |
| `placeholder: true` | Invented for the design, not yet confirmed by the school. Outlined in yellow ("ნიმუში") on previews. `npm run placeholders` lists them. Remove once confirmed. |
| `[დასაზუსტებელია]` in text | An unconfirmed fact inside a sentence. `npm run check` warns. |
| `photo:` / `cover:` | A photo **id** from `src/content/photos.yaml`, not a file path. |
| `order:` | Sort order, lower first. |
| `label:` | Small label above a heading. Write normal letters; the site renders Georgian capitals (Mtavruli). |
| `title` + `accent` (+ `titleAfter`/`after`) | Heading; `accent` gets the cyan highlight bar. |

**YAML tip:** wrap every text value in double quotes. Georgian sentences often contain `:` or `,`, which
otherwise break YAML (`title: "ფასი: 1000 ₾"`).

## Collections

### `settings/ka.yaml` — site-wide
School name, `logoSubtitle`, `phone`/`phoneHref`, `email`, `address`, links (`bookingUrl` =
Calendly, `messengerUrl`, `whatsappUrl`, `facebookUrl`, `instagramUrl`), `turnstileSiteKey` (public key of the
forms' spam check, empty = off, see docs/BACKEND.md),
`nextExhibition` (`date`, `title` → countdowns on the homepage), `nav` (menu items), `footer`, `seo`.

### `pages/ka/home.yaml` — homepage, in page order
`seo` (`title`, `description` and `photo` = the picture shown when the link is shared), `hero` (`lead` = list of paragraphs), `marquee`, `honest` (01 quote + 3 values), `studios` (02 heading), `day` (03 schedule),
`progress` (04 portfolio sample, badges), `fit` (05 quiz section: only `label` + `title`; the quiz itself comes from `pages/ka/quiz.yaml`), `videos` (06; add `youtubeId` to make a video play),
`testimonials` (07 heading), `trust` (08 cards), `price` (short block: `title`, `text`, `link`, `href` → /price; keeps `id="price"`), `join` (10 steps + form text), `faqPreview`,
`clubs` (compact block after `day`: `kicker`, `title`, `text`, `link`, `href` → /clubs, 1–3 `photos`; the full catalogue is only on /clubs),

Homepage sections can be switched off with `hidden: true` (`marquee`, `progress`, `videos`, `testimonials`, `trust`); the visible sections are numbered 01, 02, … automatically (`src/pages/index.astro`). `marquee.items` = texts of the moving banner under the hero. `honest.quoteHidden: true` hides only the quote. `day.schedule[].text` is optional.

### `pages/ka/about.yaml`
`hero` (+ 3 `stats` cards, `intro`, `links`, optional `photo`), `story.items` (optional `photo`), `team` (group names + intros: `guide`, `admin` (intro optional), `showPeople`), `founders` (heading, `intro` with {n}/{p}, `people`: `name`, `isParent`, `inMemory`, optional `photo`, optional `role` = profession or activity, one short line).
Since 2026-11-29 /about is only about who we are (founders, parents, administration). Accreditation/status and safety are answered on /faq.

### `pages/ka/privacy.yaml` — photo and data rules (/privacy)
`seo`, `hero` (`label`, `title`), `intro`, `details` (Q&A). Calm editorial page, linked only from the footer ("ფოტოების და მონაცემების წესი"). Keep it in sync with the forms (docs/BACKEND.md).

### `pages/ka/faq.yaml`
`seo`, `hero`, `categories` (id → Georgian name), `cta`.

Articles: optional `coverPosition` (CSS object-position, e.g. "50% 18%") keeps a face in view when the cover is cropped on cards. Settings `nav[].header: false` = footer page list only.

### `pages/ka/price.yaml` — admissions & fees page (/price)
`seo`, `hero` (`label`, `title`, `lead`), `fee` (main card: `amount`, `period`, `year`, `day`, `includes`), `calc` (per-school-day calculator: `ourYear`/`ourDays`, other school's fee/days, add-ons added to OUR yearly cost; per-day numbers are computed), `extras` / `terms` (`title` + cards with `title`, `text`), `steps` (`title`, `intro`, 4 items), `cta`. Calm editorial layout; calculator component: `src/components/price/PriceCalc.astro`.

### Editorial page: `pages/ka/philosophy.md` (/philosophy)
Calm editorial layout (`src/components/editorial/`: EditorialHead, EditorialBody, EditorialCta; `BaseLayout calmTop`).
The same design is used by /about (top + fact cards + `hero.intro`/`hero.links`) and by articles with `layout: editorial`
(optional `eyebrow` label and own `cta`: `title`, `text`, `button`, `href`), e.g. `network-history` and `why-we-started`.
Footer: `settings → footer` (`headline`, optional `headlineAccent`, `about` lines, `links`, e.g. the history article).

Frontmatter: `seo`, `label`, `title`, `cta` (`title`, `text`, `button`, `href`). Body = the page text (`##` = sections); the bullet list and a `<div class="pillars">…</div>` block (blank lines inside) are shown as calm cards. The page uses `BaseLayout calmTop` (white top, no cyan band). The homepage block linking here is `home.yaml → philosophy` (`title`, `text`, `link`, `photos` = carousel under the text, any number of photo ids).

### `pages/ka/questions.yaml` — weekly-question archive page (/questions)
`seo`, `hero` (`title` may contain `{n}` = number of archived questions), `topics` (id → name), `cta`.

### `pages/ka/quiz.yaml` — the quiz (/quiz, also the homepage section `fit`)
`seo` (`title` = also the Facebook / Open Graph title, keep it equal to `hero.title`), `hero`, `start` (role buttons,
`invite` texts for comparison links), `topics` (exactly 9: `name`, 3 short `stances` for the comparison screen, a `parent`
and a `student` question with exactly 3 `options` in the order structured → balanced → self-directed; the screen shuffles
them), `results` (highest first: `min` score of 0–18, `parent`/`student` type `name` + `text`, `fit` = the honest answer
about Acton shown to parents, with `buttons` `label` + `href`), `result`, `shareText`, `compare` (`{p}` = match %),
`story` (the 1080×1920 PNG). Comparison works through the link only (`/quiz?from=parent&a=212012221&to=student`), no server.

### `pages/ka/clubs.yaml` — clubs page + every single club page
`seo`; `facts` (shared by all clubs: `ages`, `agesText`, `ageMin`/`ageMax` (form age list), `frequency`, `time`,
`price` (a number, GEL per club per month: the sign-up form multiplies it), `currency`, `perMonth`, `phone`/`phoneHref`,
`audience`); `categories` (interest id → name; ids: create | tech | think | move); `days` (5 weekdays, Monday first,
`short` + `full`); `hero` (+ `facts`, 3 `photos`, `cta`); `list` (filter, view and card labels;
`{n}` = number of clubs); `join` (sign-up form text; `{n}`, `{clubs}`); `faq` (`title`/`accent` + `pending`: questions
the school has not answered yet, shown with `placeholder: true`. Confirmed club answers live in `faq/ka/` with
`category: clubs`, so the assistant can answer them too); `club` (single club page: section titles, the sample
`timeline`, `groupSize`, facts card labels, related clubs).

### `clubs/ka/<slug>.md` — one after-school club per file (URL `/clubs/<slug>`)
```yaml
name: "რობოტიკა"
order: 3                     # position everywhere (list, form)
category: tech               # create | tech | bizsport (labels in pages/ka/clubs.yaml → categories)
summary: "…"                 # card text on /clubs: short (about 100–120 characters, so cards stay even), matching the full text
icon: "M6 9h12v10H6z …"      # SVG path data, 24×24, stroked line icon, centred on 12,12
colors: { bg: "#E9FDFE", fg: "#00707A" }   # light tile + dark icon/text; check-content requires 4.5:1 contrast
photo: club-poster-robotics  # optional photo id (square club poster); card crops it 2:1 around the name, club page shows it whole
days: [1, 3]                 # weekdays it meets: 0 = Monday … 4 = Friday (drives the day filter + weekly schedule)
ages: "7–12"                 # shown as "7–12 წელი"
status: active               # active | forming (group being formed: no days yet, card shows "ჯგუფი იკრიბება")
draftDetails: true           # activities and gains still drafts (outlined on previews); placeholder = the description
activities:                  # "რას აკეთებენ მოსწავლეები" cards
  - { title: "აწყობა", text: "…" }
gains: ["ლოგიკური ფიქრი", "…"]   # "რას წაიღებს მოსწავლე" pills
guide: { name: "…", bio: "…", photo: guide-… }   # optional (photo too: without it the first letter shows); without it a placeholder guide card is shown
placeholder: true
```
Body (Markdown) = the full description, shown on the club page (the card uses `summary`). The sign-up form on `/clubs#join`
posts to `/api/lead` with `type: "club"` (see BACKEND.md); `/clubs?club=<slug>#join` pre-selects a club.

### `faq/ka/<slug>.md` — one question per file
```yaml
question: "რა ღირს სწავლა?"
category: enrollment     # status | learning | progress | daily | enrollment | clubs
order: 1
showOnHome: true         # optional: show in the homepage FAQ block
chip: "რამდენი ღირს?"     # optional: quick button in the assistant
assistantAnswer: "…"     # optional: shorter answer for the assistant (else first paragraph)
keywords: [ფასი, ღირს]   # words people might type
handoff: false           # true = assistant also says "ask a human"
```
Body (Markdown) = the full answer. URL anchor: `/faq#<slug>`.

### `questions/ka/NNN.md` — question of the week
`number` (unique), `week` (Monday date), `topic` (fairness | science | money | people), `question`,
`options` (2–4, used for voting while current), `results` (optional fallback %), `conclusion` (kids' summary),
`studios`. **The highest number is "this week's" question** on the homepage; all others form the archive at `/questions`.

### `studios/ka/<slug>.md`
`name`, `ageMin`, `ageMax`, optional `openEnded: true` (no upper limit, shown as "15+"), `photos` (list of photo ids, shown square; more than one = a carousel with arrow buttons), `color` (teal | blue | red | gold), `points` (short facts), `order`. Body = description, shown under the `points`.
The age buttons on the homepage are generated from the min/max of all studios.

### `team/ka/<slug>.md`
`name`, `group` (guide | admin | contributor), `role`, `isParent`, `facts` (badges), `photo` (optional),
`since` (optional, e.g. "2025 წლიდან", shown on the author page), `order`. Body = bio.
Guides and administration appear in the About page team block. `contributor` = someone who only writes articles (a parent,
a founder). Founders are a simple list in `about.yaml → founders` (no shares; add `photo` as photos arrive). The same file feeds the article author card and the
author page `/articles/authors/<file name>`, so bio and photo are edited in one place.

### `testimonials/ka/<slug>.md`
`name`, `role`, `order`, `approved` (the parent approved this exact wording), `photo` (optional avatar photo id; founders use their founder photo, shown black and white). Body = quote.
`npm run check` refuses `placeholder: false` without `approved: true`. Only approved quotes are shown on the homepage; with none approved, the section is hidden.

### `articles/ka/<slug>.md` — articles (სტატიები)
| Field | Meaning |
| --- | --- |
| `title` | Headline. `titleAccent` (optional) = the words of the title that get the highlight bar. |
| `description` | 1–2 sentences: card text, page lead and Google description. |
| `date` | Publication date (YYYY-MM-DD). Lists are newest first. |
| `author` | File name of a team member in `team/ka/` (without `.md`). |
| `topics` | 1–3 of the fixed list: `method` (სწავლის მეთოდი), `life` (სტუდიის ცხოვრება), `quests` (ქვესტები), `clubs` (კლუბები), `parents` (მშობლებს), `acton` (Acton-ის ფილოსოფია). |
| `cover` | Photo id from `photos.yaml`. `coverCaption` optional. The "published with parents' consent" note shows when the photo's consent is `signed`. |
| `summary` | Optional 1–4 points for the "მოკლედ, თუ 30 წამი გაქვთ" box. |
| `readMinutes` | Optional; otherwise counted from the text (words ÷ 130). |
| `draft` | `true` = only visible in `npm run dev`. |

Body = Markdown. Every `## heading` becomes an entry in the table of contents. `> quote` is shown as a navy quote card.
URLs: `/articles/<file name>`; author pages `/articles/authors/<author>`. Old `/blog/...` links redirect (`public/_redirects`).
Page copy (hero, topic labels and colours, newsletter, trial-week CTA, homepage section 08): `pages/ka/articles.yaml`.

### `photos.yaml` — photo register
```yaml
- id: market-stall
  file: market-stall.jpg          # in src/assets/photos/
  alt: "ბავშვები შაბათის ბაზრობაზე…" # Georgian description, no child names
  consent: signed                  # signed | pending | none-needed (enrolled families: signed via the enrolment contract)
  source: "Facebook, 2026"
  position: "0% 0%"               # optional: what stays in view when the photo is cropped (CSS object-position)
```
Every file in `src/assets/photos/` must be listed (the check fails otherwise). Images are resized and converted
to WebP automatically at build time.

## Interface strings
Button labels, form messages, aria labels: `src/i18n/ui.ts`.
