/**
 * Small helpers so pages never deal with locale folders, translations or photo files directly.
 *
 * Languages: Georgian (src/content/<collection>/ka/) is the source and decides WHICH entries exist. For English, each
 * entry is merged with its translation (same file name in <collection>/en/, in the `translations` collection) when one
 * exists: the translation's fields win, anything it leaves out comes from Georgian, and the Markdown body is the
 * translation's. Without a translation the Georgian entry is shown and `isUntranslated(entry, lang)` is true.
 */
import { getCollection, getEntry, type CollectionKey, type CollectionEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';
import { collections } from '@/content.config';
import { defaultLang, type Lang } from '@/i18n/ui';
import { transliterate } from '@/i18n/transliterate';

type Translatable = Exclude<CollectionKey, 'photos' | 'translations'>;

/** Folder of each collection under src/content/ (page copy shares pages/). */
const FOLDER: Record<Translatable, string> = {
  settings: 'settings', homePage: 'pages', aboutPage: 'pages', privacyPage: 'pages', pricePage: 'pages', faqPage: 'pages',
  questionsPage: 'pages', editorialPages: 'pages', clubsPage: 'pages', articlesPage: 'pages',
  clubs: 'clubs', studios: 'studios', faq: 'faq', questions: 'questions', team: 'team', testimonials: 'testimonials', articles: 'articles',
};

const isPlainObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v) && !(v instanceof Date);

/**
 * Translation over source. Objects: field by field. Lists of objects (schedule, steps…): item by item, but only while
 * both lists have the same length; once Georgian gains or loses an item the whole list shows in Georgian until the
 * translation is updated (so a time or photo never ends up next to the wrong text). Lists of plain values (keywords,
 * gains): the translation's list as written.
 */
export function mergeTranslation(source: unknown, tr: unknown): unknown {
  if (tr === undefined || tr === null) return source;
  if (isPlainObject(source) && isPlainObject(tr)) {
    const out: Record<string, unknown> = { ...source };
    for (const [k, v] of Object.entries(tr)) out[k] = mergeTranslation(source[k], v);
    return out;
  }
  if (Array.isArray(source) && Array.isArray(tr) && source.some(isPlainObject)) {
    return source.length === tr.length ? source.map((item, i) => mergeTranslation(item, tr[i])) : source;
  }
  return tr;
}

/** Translation entries by id ("clubs/en/art", "pages/en/home", "settings/en"). */
async function translationsById() {
  return new Map((await getCollection('translations')).map((e) => [e.id, e]));
}

function translationId(collection: Translatable, sourceId: string, lang: Lang) {
  return collection === 'settings' ? `settings/${lang}` : `${FOLDER[collection]}/${lang}/${slugOf(sourceId)}`;
}

/** The entry in `lang`: the Georgian entry merged with its translation, or the Georgian entry itself if there is none. */
async function localize<C extends Translatable>(collection: C, entry: CollectionEntry<C>, lang: Lang): Promise<CollectionEntry<C>> {
  if (lang === defaultLang) return entry;
  const tr = (await translationsById()).get(translationId(collection, entry.id, lang));
  if (!tr) return entry;
  const merged = mergeTranslation(entry.data, tr.data);
  const parsed = (collections[collection] as { schema: { safeParse: (v: unknown) => { success: boolean; data?: unknown; error?: { message: string } } } }).schema.safeParse(merged);
  if (!parsed.success) throw new Error(`Translation ${tr.filePath} does not fit the ${collection} fields: ${parsed.error?.message}`);
  const body = (tr as { body?: string }).body;
  const isMarkdown = typeof tr.filePath === 'string' && tr.filePath.endsWith('.md');
  return {
    ...entry,
    id: collection === 'settings' ? lang : `${lang}/${slugOf(entry.id)}`,
    data: parsed.data,
    ...(isMarkdown ? { body, rendered: (tr as { rendered?: unknown }).rendered, filePath: tr.filePath } : {}),
  } as CollectionEntry<C>;
}

/** Entries of a collection in one language. The list is always the Georgian files; see the note at the top. */
export async function getLocalized<C extends Translatable>(collection: C, lang: Lang = defaultLang): Promise<CollectionEntry<C>[]> {
  const source = (await getCollection(collection)) as CollectionEntry<C>[];
  return Promise.all(source.map((e) => localize(collection, e, lang)));
}

/** One entry by file name (without .md) in `lang`, or undefined if there is no Georgian file of that name. */
export async function getLocalizedEntry<C extends Translatable>(collection: C, slug: string, lang: Lang = defaultLang): Promise<CollectionEntry<C> | undefined> {
  const entry = (await getCollection(collection)).find((e) => slugOf(e.id) === slug) as CollectionEntry<C> | undefined;
  return entry && localize(collection, entry, lang);
}

/** True when a page in another language shows a Georgian entry because its translation file does not exist yet. */
export const isUntranslated = (entry: { id: string }, lang: Lang) => lang !== defaultLang && !entry.id.startsWith(`${lang}/`) && entry.id !== lang;

export async function getSettings(lang: Lang = defaultLang) {
  const entry = await getEntry('settings', defaultLang);
  if (!entry) throw new Error(`Missing src/content/settings/${defaultLang}.yaml`);
  return (await localize('settings', entry, lang)).data;
}

type PageKey = 'homePage' | 'aboutPage' | 'privacyPage' | 'pricePage' | 'faqPage' | 'questionsPage' | 'articlesPage' | 'clubsPage';
const PAGE_FILES: Record<PageKey, string> = { homePage: 'home', aboutPage: 'about', privacyPage: 'privacy', pricePage: 'price', faqPage: 'faq', questionsPage: 'questions', articlesPage: 'articles', clubsPage: 'clubs' };

/** An editorial page text (philosophy) from pages/<lang>/<name>.md, for render(). */
export async function getEditorial(name: 'philosophy', lang: Lang = defaultLang) {
  const entry = await getLocalizedEntry('editorialPages', name, lang);
  if (!entry) throw new Error(`Missing src/content/pages/${defaultLang}/${name}.md`);
  return entry;
}

export async function getPage<C extends PageKey>(collection: C, lang: Lang = defaultLang): Promise<CollectionEntry<C>['data']> {
  const name = PAGE_FILES[collection];
  const entry = await getLocalizedEntry(collection, name, lang);
  if (!entry) throw new Error(`Missing src/content/pages/${defaultLang}/${name}.yaml`);
  return entry.data as CollectionEntry<C>['data'];
}

/** Which page-copy file each page uses (path without language prefix). Used for the "page not translated" note. */
const ROUTE_FILES: Record<string, string> = {
  '/': 'home', '/about': 'about', '/privacy': 'privacy', '/price': 'price', '/faq': 'faq',
  '/questions': 'questions', '/articles': 'articles', '/clubs': 'clubs', '/philosophy': 'philosophy',
};

/** True when the page at `path` (no language prefix) has no translation of its page-copy file in `lang`. */
export async function isPageUntranslated(path: string, lang: Lang): Promise<boolean> {
  if (lang === defaultLang) return false;
  const name = ROUTE_FILES[path.replace(/\/$/, '') || '/'];
  return Boolean(name) && !(await translationsById()).has(`pages/${lang}/${name}`);
}

/** The slug part of an entry id: "ka/network-history" → "network-history". */
export const slugOf = (id: string) => id.split('/').slice(1).join('/');

/* ---------- Photos ---------- */
const files = import.meta.glob<{ default: ImageMetadata }>('/src/assets/photos/*.{jpg,jpeg,png,webp,avif}', { eager: true });

/** A photo by id, with its alt text in `lang`. */
export async function getPhoto(id: string, lang: Lang = defaultLang) {
  const entry = await getEntry('photos', id);
  if (!entry) throw new Error(`Photo "${id}" is not listed in src/content/photos.yaml`);
  const mod = files[`/src/assets/photos/${entry.data.file}`];
  if (!mod) throw new Error(`Photo file src/assets/photos/${entry.data.file} not found (photo id "${id}")`);
  return { src: mod.default, alt: await photoAlt(id, entry.data.alt, lang), consent: entry.data.consent, ogPosition: entry.data.ogPosition };
}

/** Alt text in `lang`: src/content/photos/<lang>.yaml (id → text); portraits ("პორტრეტი: <name>") are translated here. */
async function photoAlt(id: string, alt: string, lang: Lang): Promise<string> {
  if (lang === defaultLang) return alt;
  const map = ((await translationsById()).get(`photos/${lang}`)?.data ?? {}) as Record<string, unknown>;
  if (typeof map[id] === 'string') return map[id] as string;
  const portrait = alt.match(/^პორტრეტი:\s*(.+)$/);
  return portrait ? `Portrait: ${transliterate(portrait[1])}` : alt;
}

/** True when `slug` in `collection` has its own translation file in `lang` (Georgian always counts as translated). */
export async function hasTranslation(collection: Translatable, slug: string, lang: Lang): Promise<boolean> {
  if (lang === defaultLang) return true;
  return (await translationsById()).has(`${FOLDER[collection]}/${lang}/${slug}`);
}
