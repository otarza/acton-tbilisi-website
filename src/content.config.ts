/**
 * CONTENT MODEL — the single source of truth for what content exists and which fields it has.
 *
 * Every collection lives in src/content/<collection>/<locale>/...  (ka = Georgian, the source; en = English translation).
 * A translation is the same file name in the en/ folder with the same fields, texts translated (docs/I18N.md).
 * If you add or rename a field here, update docs/CONTENT.md in the same change.
 *
 * Shared conventions:
 *  - `placeholder: true`  → the text was invented for the design and must be confirmed by the school.
 *                           `npm run placeholders` lists all of them. Remove the flag once confirmed.
 *  - `photo`              → an id from src/content/photos.yaml (never a raw file path).
 *  - `order`              → lower numbers come first.
 */
import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

const placeholder = z.boolean().default(false);
const photoId = z.string();

/* ---------- Site-wide settings (contacts, nav, dates) ---------- */
const settings = defineCollection({
  loader: glob({ pattern: 'ka.yaml', base: './src/content/settings' }),
  schema: z.object({
    schoolName: z.string(),
    schoolNameShort: z.string(),
    logoSubtitle: z.string(),
    phone: z.string(),
    phoneHref: z.string(),
    email: z.string(),
    address: z.string(),
    addressPlaceholder: placeholder,
    bookingUrl: z.string(),
    messengerUrl: z.string(),
    whatsappUrl: z.string(),
    facebookUrl: z.string(),
    instagramUrl: z.string(),
    /** Cloudflare Turnstile site key (public) for the spam check on forms. Empty = no check. See docs/BACKEND.md. */
    turnstileSiteKey: z.string().default(''),
    /** Google Analytics 4 measurement ID (G-…, public). Loaded only on the live domain. Empty = off. See docs/ANALYTICS.md. */
    gaMeasurementId: z.string().default(''),
    nextExhibition: z.object({ date: z.coerce.date(), title: z.string(), placeholder }),
    /** `header: false` = only in the footer page list, not in the top menu. */
    nav: z.array(z.object({ label: z.string(), href: z.string(), header: z.boolean().default(true) })),
    footer: z.object({
      headline: z.string(),
      headlineAccent: z.string().default(''),
      /** Lines under the school name. A line can be plain text, or { link, href, after } for a linked part followed by text. */
      about: z.array(z.union([z.string(), z.object({ link: z.string(), href: z.string(), after: z.string().default('') })])),
      /** Extra links in the footer's first (school) column, e.g. the history page. */
      links: z.array(z.object({ label: z.string(), href: z.string() })).default([]),
    }),
    seo: z.object({ title: z.string(), description: z.string() }),
  }),
});

/* ---------- Page copy (one YAML file per page; free-form but validated) ---------- */
const sectionHeading = z.object({
  label: z.string(),
  title: z.string(),
  accent: z.string().optional(),
  titleAfter: z.string().optional(),
  placeholder,
  /** true = the section is not shown (e.g. until real content exists). Homepage section numbers close the gap. */
  hidden: z.boolean().default(false),
});

const homePage = defineCollection({
  loader: glob({ pattern: 'ka/home.yaml', base: './src/content/pages' }),
  schema: z.object({
    /** `photo` = the picture shown when the homepage link is shared (Facebook, WhatsApp, X…). */
    seo: z.object({ title: z.string(), description: z.string(), photo: photoId.default('fair-focus') }),
    hero: z.object({
      title: z.string(),
      /** Optional highlighted words after the title (none since the calm hero, 2026-11-29). */
      accent: z.string().default(''),
      /** One item = one paragraph. */
      lead: z.array(z.string()),
      cta: z.string(),
      photo: photoId,
      placeholder,
    }),
    /** Moving banner under the hero. */
    marquee: z.object({ hidden: z.boolean().default(false), items: z.array(z.string()) }),
    honest: sectionHeading.extend({
      quote: z.string(),
      quoteAuthor: z.string(),
      /** true = the quote is not shown (until a confirmed quote exists); the values list stays. */
      quoteHidden: z.boolean().default(false),
      values: z.array(z.string()),
    }),
    studios: sectionHeading,
    day: sectionHeading.extend({
      schedule: z.array(z.object({ time: z.string(), title: z.string(), text: z.string().default('') })),
      /** Calm cards next to the schedule that explain the rhythm of the day, plus an optional link under them. */
      rhythm: z.array(z.object({ title: z.string(), text: z.string() })).default([]),
      rhythmLink: z.string().optional(),
      rhythmHref: z.string().default('/philosophy'),
    }),
    progress: sectionHeading.extend({
      sample: z.object({
        name: z.string(),
        meta: z.string(),
        bars: z.array(z.object({ label: z.string(), value: z.string(), percent: z.number(), color: z.enum(['blue', 'teal', 'red']) })),
        goal: z.string(),
      }),
      badges: z.array(z.object({ label: z.string(), color: z.enum(['blue', 'teal', 'red', 'gold']) })),
      exhibitionText: z.string(),
    }),
    /** Homepage quiz section: heading only. The quiz itself (questions, results…) is in pages/<lang>/quiz.yaml. */
    fit: sectionHeading,
    videos: sectionHeading.extend({
      note: z.string(),
      items: z.array(
        z.object({ title: z.string(), subtitle: z.string().optional(), duration: z.string(), photo: photoId, youtubeId: z.string().default('') }),
      ),
    }),
    testimonials: sectionHeading,
    trust: sectionHeading.extend({
      cards: z.array(z.object({ kind: z.enum(['accreditation', 'team', 'safety']), title: z.string(), big: z.string().optional(), text: z.string(), href: z.string() })),
    }),
    /** Short price block (full page: /price, pages/<lang>/price.yaml). Keeps id="price" so old /#price links still land here. */
    price: z.object({ title: z.string(), text: z.string(), link: z.string(), href: z.string().default('/price') }),
    join: sectionHeading.extend({
      steps: z.array(z.object({ title: z.string(), text: z.string() })),
      formTitle: z.string(),
    }),
    faqPreview: z.object({ label: z.string(), allLink: z.string() }),
    /** Homepage clubs section (after "day"). Club names and icons come from the clubs collection. */
    /** Short block linking to /philosophy (between the daily schedule/clubs and the fit check). */
    philosophy: z.object({ title: z.string(), text: z.string(), link: z.string(), href: z.string().default('/philosophy'), photos: z.array(photoId).default([]) }),
    clubs: z.object({
      kicker: z.string(),
      title: z.string(),
      text: z.string(),
      link: z.string(),
      href: z.string().default('/clubs'),
      /** 2–3 real club photos shown next to the text. */
      photos: z.array(photoId).min(1).max(3),
    }),
  }),
});

const aboutPage = defineCollection({
  loader: glob({ pattern: 'ka/about.yaml', base: './src/content/pages' }),
  schema: z.object({
    seo: z.object({ title: z.string(), description: z.string() }),
    hero: z.object({
      label: z.string(), title: z.string(), accent: z.string(), after: z.string().optional(), lead: z.string(),
      stats: z.array(z.object({ big: z.string(), text: z.string() })), placeholder,
      /** Short intro under the fact cards, and plain links (e.g. to the full articles). */
      intro: z.string().optional(),
      links: z.array(z.object({ label: z.string(), href: z.string() })).default([]),
      /** Wide photo after the intro, with a short caption. */
      photo: z.object({ id: photoId, caption: z.string().optional() }).optional(),
    }),
    story: sectionHeading.extend({ items: z.array(z.object({ when: z.string(), title: z.string(), text: z.string() })), photo: photoId.optional() }),
    team: sectionHeading.extend({
      groups: z.object({ guide: z.object({ label: z.string(), intro: z.string(), showPeople: z.boolean().default(true) }), admin: z.object({ label: z.string(), intro: z.string().optional(), showPeople: z.boolean().default(true) }) }),
      bioNote: z.string(),
    }),
    /** Founders (owners) block. People only, no shares. `intro` may use {n} (all founders) and {p} (parents). */
    founders: sectionHeading.extend({
      intro: z.string(),
      parentLabel: z.string(),
      memoryLabel: z.string(),
      people: z.array(z.object({ name: z.string(), isParent: z.boolean().default(false), inMemory: z.boolean().default(false), photo: photoId.optional(), /** Profession or activity, one short line under the name. */ role: z.string().optional() })),
      /** Translations only (pages/en/about.yaml): Georgian name or role → English. Names not listed are transliterated. */
      glossary: z.record(z.string(), z.string()).default({}),
    }),
  }),
});

/** Photo and data rules page (/privacy), calm editorial layout. Footer link "ფოტოების და მონაცემების წესი". */
const privacyPage = defineCollection({
  loader: glob({ pattern: 'ka/privacy.yaml', base: './src/content/pages' }),
  schema: z.object({
    seo: z.object({ title: z.string(), description: z.string() }),
    hero: z.object({ label: z.string(), title: z.string() }),
    intro: z.string(),
    details: z.array(z.object({ q: z.string(), a: z.string() })),
  }),
});

const faqPage = defineCollection({
  loader: glob({ pattern: 'ka/faq.yaml', base: './src/content/pages' }),
  schema: z.object({
    seo: z.object({ title: z.string(), description: z.string() }),
    hero: z.object({ label: z.string(), title: z.string(), lead: z.string() }),
    categories: z.record(z.string(), z.string()),
    cta: z.object({ title: z.string(), text: z.string(), button: z.string(), href: z.string().default('/#join') }),
  }),
});

/** Calm editorial page texts in pages/<lang>/: philosophy.md (/philosophy). Frontmatter = page bits, body = the text.
 *  (Articles can use the same design with `layout: editorial`.) */
const editorialPages = defineCollection({
  loader: glob({ pattern: 'ka/philosophy.md', base: './src/content/pages' }),
  schema: z.object({
    seo: z.object({ title: z.string(), description: z.string() }).optional(),
    label: z.string().optional(),
    title: z.string().optional(),
    cta: z.object({ title: z.string(), text: z.string(), button: z.string(), href: z.string().default('/#join') }).optional(),
  }),
});

/** Quiz page (/quiz), also shown in the homepage section `fit`. Scoring rules: comments in pages/ka/quiz.yaml. */
const quizQuestion = z.object({ q: z.string(), options: z.array(z.string()).length(3) });
const quizPage = defineCollection({
  loader: glob({ pattern: 'ka/quiz.yaml', base: './src/content/pages' }),
  schema: z.object({
    seo: z.object({ title: z.string(), description: z.string() }),
    hero: z.object({ label: z.string(), title: z.string(), lead: z.string() }),
    start: z.object({
      question: z.string(), parent: z.string(), student: z.string(),
      invite: z.object({ toChild: z.string(), toParent: z.string(), fromChild: z.string() }),
    }),
    topics: z.array(z.object({ name: z.string(), stances: z.array(z.string()).length(3), parent: quizQuestion, student: quizQuestion })).length(9),
    results: z.array(z.object({
      min: z.number().int().min(0).max(18),
      parent: z.object({ name: z.string(), text: z.string() }),
      student: z.object({ name: z.string(), text: z.string() }),
      fit: z.object({ label: z.string(), text: z.string(), buttons: z.array(z.object({ label: z.string(), href: z.string() })).default([]) }),
    })).min(1),
    result: z.object({
      kicker: z.object({ parent: z.string(), student: z.string() }),
      fitTitle: z.string(), childNow: z.string(), childLink: z.string(), sendTitle: z.string(), sendText: z.string(),
      parentNow: z.string(), parentLink: z.string(),
    }),
    shareText: z.object({ toParent: z.string(), toChild: z.string(), fromChild: z.string() }),
    compare: z.object({
      parentStudent: z.object({ kicker: z.string(), headline: z.string() }),
      parentParent: z.object({ kicker: z.string(), headline: z.string() }),
      studentStudent: z.object({ kicker: z.string(), headline: z.string() }),
      labels: z.object({ parent: z.string(), student: z.string(), youParent: z.string(), otherParent: z.string(), youStudent: z.string(), otherStudent: z.string() }),
      same: z.string(), sameNone: z.string(), diff: z.string(), diffNote: z.string(), diffNone: z.string(),
    }),
    story: z.object({ button: z.string(), myType: z.string(), match: z.string(), cta: z.string() }),
  }),
});

/** Weekly-question archive page (/questions). The questions themselves: src/content/questions/<lang>/. */
const questionsPage = defineCollection({
  loader: glob({ pattern: 'ka/questions.yaml', base: './src/content/pages' }),
  schema: z.object({
    seo: z.object({ title: z.string(), description: z.string() }),
    hero: z.object({ label: z.string(), title: z.string(), accent: z.string(), lead: z.string() }),
    /** Shown instead of the archive while there are no questions yet. */
    empty: z.object({ title: z.string(), accent: z.string(), lead: z.string() }),
    topics: z.record(z.string(), z.string()),
    cta: z.object({ title: z.string(), accent: z.string(), button: z.string() }),
  }),
});

/** The fixed article topic list. Labels and colours: src/content/pages/ka/articles.yaml → topics. Add a topic in both places. */
export const ARTICLE_TOPICS = ['method', 'life', 'quests', 'clubs', 'parents', 'acton'] as const;
const articlesPage = defineCollection({
  loader: glob({ pattern: 'ka/articles.yaml', base: './src/content/pages' }),
  schema: z.object({
    seo: z.object({ title: z.string(), description: z.string() }),
    hero: z.object({ label: z.string(), title: z.string(), lead: z.string() }),
    /** Label + tag colour for every topic in ARTICLE_TOPICS. */
    topics: z.record(z.enum(ARTICLE_TOPICS), z.object({ label: z.string(), color: z.enum(['blue', 'teal', 'gold', 'red', 'green', 'navy']) })),
    /** Filters, search and sorting appear only once there are more than `filtersFrom` articles. */
    list: z.object({ title: z.string(), filtersFrom: z.number().int().default(6) }),
    newsletter: z.object({ enabled: z.boolean(), title: z.string(), accent: z.string(), text: z.string(), success: z.string(), placeholder }),
    cta: z.object({ title: z.string(), accent: z.string(), text: z.string(), button: z.string(), secondary: z.string() }),
    home: sectionHeading.extend({ intro: z.string() }),
  }),
});

/** Club interest groups. Labels: src/content/pages/ka/clubs.yaml → categories. */
export const CLUB_CATEGORIES = ['create', 'tech', 'bizsport'] as const;
const clubsPage = defineCollection({
  loader: glob({ pattern: 'ka/clubs.yaml', base: './src/content/pages' }),
  schema: z.object({
    seo: z.object({ title: z.string(), description: z.string() }),
    /** Facts shared by every club. `price` is a number (GEL per club per month), used for the live total. */
    facts: z.object({
      ages: z.string(),
      agesText: z.string(),
      ageMin: z.number().int(),
      ageMax: z.number().int(),
      frequency: z.string(),
      time: z.string(),
      /** Short note after the time, e.g. "გაყვანა 18:00-მდე". */
      timeNote: z.string().default(''),
      price: z.number(),
      currency: z.string(),
      perMonth: z.string(),
      phone: z.string(),
      phoneHref: z.string(),
      audience: z.string(),
    }),
    categories: z.record(z.enum(CLUB_CATEGORIES), z.string()),
    /** Weekday names, Monday first. Club `days` are indexes into this list (0 = Monday). */
    days: z.array(z.object({ short: z.string(), full: z.string() })).length(5),
    hero: z.object({
      kicker: z.string(),
      title: z.string(),
      accent: z.string().default(''),
      lead: z.string(),
      facts: z.array(z.object({ big: z.string(), text: z.string() })),
      photos: z.array(photoId).length(3),
      cta: z.string(),
    }),
    steps: z.array(z.object({ title: z.string(), text: z.string() })),
    list: z.object({
      title: z.string(),
      accent: z.string().default(''),
      viewCards: z.string(),
      viewWeek: z.string(),
      interest: z.string(),
      day: z.string(),
      all: z.string(),
      anyDay: z.string(),
      daysPlaceholderNote: z.string(),
      weekNote: z.string(),
      total: z.string(),
      found: z.string(),
      clear: z.string(),
      noResultsTitle: z.string(),
      noResultsText: z.string(),
      noResultsButton: z.string(),
      /** Badge + line for clubs whose group is still being formed (status: forming). */
      forming: z.string(),
      formingNote: z.string(),
      /** Under the weekly schedule; {clubs} = names of the forming clubs. */
      formingWeek: z.string(),
      add: z.string(),
      added: z.string(),
      details: z.string(),
    }),
    join: z.object({
      title: z.string(),
      accent: z.string().default(''),
      text: z.string(),
      chosen: z.string(),
      chooseHint: z.string(),
      whichClubs: z.string(),
      school: z.string(),
      schoolOurs: z.string(),
      schoolOther: z.string(),
      agePlaceholder: z.string(),
      ageSuffix: z.string(),
      note: z.string().default(''),
      success: z.string(),
      successChoice: z.string(),
      successNone: z.string(),
      again: z.string(),
      required: z.string(),
    }),
    faq: z.object({
      title: z.string(),
      accent: z.string(),
      /** Questions the school still has to answer. Confirmed answers live in src/content/faq/ka/ (category: clubs). */
      pending: z.array(z.object({ q: z.string(), a: z.string(), placeholder })).default([]),
    }),
    club: z.object({
      switcher: z.string(),
      breadcrumb: z.string(),
      signUp: z.string(),
      activities: z.object({ title: z.string(), accent: z.string(), after: z.string().optional() }),
      timeline: z.object({ title: z.string(), accent: z.string(), placeholder, items: z.array(z.object({ time: z.string(), title: z.string(), text: z.string() })) }),
      gains: z.object({ title: z.string(), accent: z.string(), after: z.string().optional() }),
      guide: z.object({ label: z.string(), emptyName: z.string(), emptyBio: z.string() }),
      factsTitle: z.string(),
      factLabels: z.object({ ages: z.string(), frequency: z.string(), time: z.string(), days: z.string(), group: z.string(), audience: z.string(), price: z.string() }),
      groupSize: z.object({ value: z.string(), placeholder }),
      question: z.string(),
      related: z.object({ title: z.string(), accent: z.string(), after: z.string().optional(), all: z.string(), see: z.string() }),
    }),
  }),
});

/* ---------- Repeating content (one Markdown file per item) ---------- */
const studios = defineCollection({
  loader: glob({ pattern: 'ka/**/*.md', base: './src/content/studios' }),
  schema: z.object({
    name: z.string(),
    ageMin: z.number().int(),
    ageMax: z.number().int(),
    /** true = no upper age limit: shown as "15+" (ageMax is then the last age button). */
    openEnded: z.boolean().default(false),
    /** Square photos, in order. With more than one, the card shows a carousel. */
    photos: z.array(photoId).min(1),
    color: z.enum(['teal', 'blue', 'red', 'gold']),
    points: z.array(z.string()),
    order: z.number().default(0),
    placeholder,
  }),
});

/* ---------- After-school clubs (კლუბები): one file per club, body = description ---------- */
const clubs = defineCollection({
  loader: glob({ pattern: 'ka/**/*.md', base: './src/content/clubs' }),
  schema: z.object({
    name: z.string(),
    order: z.number().default(100),
    category: z.enum(CLUB_CATEGORIES),
    /** Short card text on /clubs (about 100–120 characters, so the cards stay even). The body is the full text on the club page. */
    summary: z.string(),
    /** SVG path data (24×24 viewBox, stroked) for the club icon. */
    icon: z.string(),
    /** Light tile background + dark icon/text colour. Pick a pair with at least 4.5:1 contrast. */
    colors: z.object({ bg: z.string().regex(/^#[0-9A-Fa-f]{6}$/), fg: z.string().regex(/^#[0-9A-Fa-f]{6}$/) }),
    /** Cover photo id from photos.yaml. Without one the card has no picture and the club page shows the coloured icon tile. */
    photo: photoId.optional(),
    /** Weekdays the club meets: 0 = Monday … 4 = Friday. Empty while the group is being formed. */
    days: z.array(z.number().int().min(0).max(4)).max(5).default([]),
    /** Ages for this club, e.g. "5–15" or "8+" (shown with "წელი"). */
    ages: z.string(),
    /** active = meets on fixed days; forming = group is being formed (sign-up open, days not fixed yet). */
    status: z.enum(['active', 'forming']).default('active'),
    activities: z.array(z.object({ title: z.string(), text: z.string() })).default([]),
    gains: z.array(z.string()).default([]),
    guide: z.object({ name: z.string(), bio: z.string(), photo: photoId.optional() }).optional(),
    /** true = activities and gains (club page) are drafts still to be reviewed (outlined on previews). */
    draftDetails: z.boolean().default(false),
    placeholder,
  }),
});

export const FAQ_CATEGORIES = ['status', 'learning', 'progress', 'daily', 'enrollment', 'clubs'] as const;
const faq = defineCollection({
  loader: glob({ pattern: 'ka/**/*.md', base: './src/content/faq' }),
  schema: z.object({
    question: z.string(),
    category: z.enum(FAQ_CATEGORIES),
    order: z.number().default(100),
    showOnHome: z.boolean().default(false),
    /** Short answer the on-site assistant gives. If missing, the assistant uses the first paragraph. */
    assistantAnswer: z.string().optional(),
    /** Extra words people might type, to help the assistant find this answer. */
    keywords: z.array(z.string()).default([]),
    /** Optional short button label: this question is offered as a quick-pick chip in the assistant. */
    chip: z.string().optional(),
    /** true = the assistant must hand this topic to a human after answering. */
    handoff: z.boolean().default(false),
    placeholder,
  }),
});

export const QUESTION_TOPICS = ['fairness', 'science', 'money', 'people'] as const;
const questions = defineCollection({
  loader: glob({ pattern: 'ka/**/*.md', base: './src/content/questions' }),
  schema: z.object({
    number: z.number().int().positive(),
    week: z.coerce.date(),
    topic: z.enum(QUESTION_TOPICS),
    question: z.string(),
    /** Answer choices shown for voting (only used while this is the current question). */
    options: z.array(z.string()).min(2).max(4).default(['დიახ', 'არა', 'დამოკიდებულია']),
    /** Optional fallback percentages, same order as options, shown when live votes are unavailable. */
    results: z.array(z.number()).optional(),
    conclusion: z.string().optional(),
    studios: z.string().optional(),
    placeholder,
  }),
});

const team = defineCollection({
  loader: glob({ pattern: 'ka/**/*.md', base: './src/content/team' }),
  schema: z.object({
    name: z.string(),
    /** guide / admin = shown on the About page team block. contributor = only an article author (a founder, a parent…).
     *  Founders are a plain list in pages/<lang>/about.yaml → founders. */
    group: z.enum(['guide', 'admin', 'contributor']),
    role: z.string(),
    isParent: z.boolean().default(false),
    facts: z.array(z.string()).default([]),
    photo: photoId.optional(),
    /** Short text for the author page, e.g. "2025 წლიდან". */
    since: z.string().optional(),
    order: z.number().default(100),
    placeholder,
  }),
});

const testimonials = defineCollection({
  loader: glob({ pattern: 'ka/**/*.md', base: './src/content/testimonials' }),
  schema: z.object({
    name: z.string(),
    role: z.string(),
    order: z.number().default(100),
    /** The parent approved this exact wording for the website. */
    approved: z.boolean().default(false),
    /** Round avatar photo (an id from photos.yaml); founders use their founder photo. Without it, the initial is shown. */
    photo: photoId.optional(),
    placeholder,
  }),
});

/* ---------- Articles (სტატიები) ---------- */
const articles = defineCollection({
  loader: glob({ pattern: 'ka/**/*.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string(),
    /** Optional: the words of the title to show on the highlight bar (must appear in `title`). */
    titleAccent: z.string().optional(),
    description: z.string(),
    date: z.coerce.date(),
    /** File name of a team member in src/content/team/<lang>/ (without .md), e.g. "salome-davituliani". */
    author: z.string(),
    topics: z.array(z.enum(ARTICLE_TOPICS)).min(1).max(3),
    cover: photoId,
    coverCaption: z.string().optional(),
    /** Optional crop focus for the cover on cards (CSS object-position), e.g. "50% 18%" to keep a face in view. */
    coverPosition: z.string().optional(),
    /** "Short version, if you have 30 seconds": 1–4 bullet points shown above the text. */
    summary: z.array(z.string()).max(4).default([]),
    /** Minutes to read. Leave empty: it is counted from the text. */
    readMinutes: z.number().int().positive().optional(),
    draft: z.boolean().default(false),
    /** 'editorial' = calm layout like /philosophy (white top, 720px column, list cards, navy CTA); 'classic' = default. */
    layout: z.enum(['classic', 'editorial']).default('classic'),
    /** Editorial layout: small label above the title (default: the first topic). */
    eyebrow: z.string().optional(),
    /** Editorial layout: own CTA at the end (default: the articles page CTA). */
    cta: z.object({ title: z.string(), text: z.string().optional(), button: z.string(), href: z.string().default('/#join') }).optional(),
    placeholder,
  }),
});

/* ---------- Photo register (alt text + consent for every photo) ---------- */
const photos = defineCollection({
  loader: file('./src/content/photos.yaml'),
  schema: z.object({
    id: z.string(),
    file: z.string(),
    alt: z.string(),
    /** signed = written parental consent on file; pending = not yet; none-needed = no identifiable children. */
    consent: z.enum(['signed', 'pending', 'none-needed']),
    source: z.string().optional(),
    note: z.string().optional(),
    /** Optional crop focus wherever the photo is cropped to fit (CSS object-position), e.g. "0% 0%" keeps the top-left corner. */
    position: z.string().optional(),
  }),
});

/* ---------- Admissions & fees page (/price): pages/<lang>/price.yaml ---------- */
/** Per-day calculator. Per-day numbers are computed (yearly fee ÷ school days), not typed in. */
const priceCalc = z.object({
  title: z.string(),
  intro: z.string(),
  ourYear: z.number(),          // our yearly tuition, GEL
  ourDays: z.number(),          // our school days per year
  otherFee: z.string(),         // input label: other school's yearly fee
  otherDays: z.string(),        // input label: other school's school days
  otherDaysDefault: z.number(),
  otherDaysHint: z.string(),
  addonsTitle: z.string(),
  addons: z.array(z.object({ label: z.string(), yearly: z.number() })),  // added to OUR yearly cost when ticked
  resultOther: z.string(),
  resultOurs: z.string(),
  moreDays: z.string(),         // "{n}" = how many more school days we have
  empty: z.string(),
  note: z.string(),
});

const pricePage = defineCollection({
  loader: glob({ pattern: 'ka/price.yaml', base: './src/content/pages' }),
  schema: z.object({
    seo: z.object({ title: z.string(), description: z.string() }),
    hero: z.object({ label: z.string(), title: z.string(), lead: z.string() }),
    /** Main fee card (left) + calculator (right). */
    fee: z.object({ amount: z.string(), period: z.string(), year: z.string(), day: z.string(), includes: z.array(z.string()), link: z.object({ label: z.string(), href: z.string() }).optional() }),
    calc: priceCalc,
    extras: z.object({ title: z.string(), items: z.array(z.object({ title: z.string(), text: z.string() })) }),
    terms: z.object({ title: z.string(), items: z.array(z.object({ title: z.string(), text: z.string() })) }),
    steps: z.object({ title: z.string(), intro: z.string(), items: z.array(z.object({ title: z.string(), text: z.string() })) }),
    cta: z.object({ title: z.string(), text: z.string(), button: z.string(), href: z.string().default('/#join') }),
  }),
});

/* ---------- Translations (English) ----------
 * Same file name in an en/ folder next to the Georgian one (settings: settings/en.yaml). A translation holds only
 * the texts (photos: photos/en.yaml, id → alt text): every field it leaves out (numbers, dates, photos, links, order…) is taken from the Georgian file, so
 * prices or photos changed in Georgian never go stale in English. src/lib/content.ts merges the two and checks the
 * result against the collection's schema above. See docs/I18N.md. */
const translations = defineCollection({
  loader: glob({ pattern: ['*/en/**/*.{md,yaml}', 'settings/en.yaml', 'photos/en.yaml'], base: './src/content' }),
  schema: z.record(z.string(), z.unknown()),
});

export const collections = { settings, homePage, aboutPage, privacyPage, pricePage, faqPage, questionsPage, quizPage, editorialPages, clubsPage, clubs, studios, faq, questions, team, testimonials, articles, articlesPage, photos, translations };
