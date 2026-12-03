/**
 * Small helpers so pages never deal with locale folders or photo files directly.
 */
import { getCollection, getEntry, type CollectionKey, type CollectionEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';
import { defaultLang, type Lang } from '@/i18n/ui';

/**
 * Entries of a collection for one language (files in src/content/<collection>/<lang>/).
 * Georgian is the source: the list is always the Georgian files. For another language each file is swapped for its
 * translation (same file name in the <lang>/ folder) when one exists; otherwise the Georgian entry is kept, and
 * `isUntranslated(entry, lang)` is true so the page can say so.
 */
export async function getLocalized<C extends CollectionKey>(collection: C, lang: Lang = defaultLang): Promise<CollectionEntry<C>[]> {
  const all = (await getCollection(collection)) as CollectionEntry<C>[];
  const source = all.filter((e) => e.id.startsWith(`${defaultLang}/`));
  if (lang === defaultLang) return source;
  const translated = new Map(all.filter((e) => e.id.startsWith(`${lang}/`)).map((e) => [slugOf(e.id), e]));
  return source.map((e) => translated.get(slugOf(e.id)) ?? e);
}

/** An entry by id, or undefined. (getEntry would print a warning for every missing translation.) */
async function findEntry<C extends CollectionKey>(collection: C, id: string): Promise<CollectionEntry<C> | undefined> {
  return ((await getCollection(collection)) as CollectionEntry<C>[]).find((e) => e.id === id);
}

/** One entry by file name, in `lang` if translated, else the Georgian one (or undefined if neither exists). */
export async function getLocalizedEntry<C extends CollectionKey>(collection: C, slug: string, lang: Lang = defaultLang): Promise<CollectionEntry<C> | undefined> {
  return ((lang !== defaultLang && (await findEntry(collection as any, `${lang}/${slug}`))) || (await getEntry(collection as any, `${defaultLang}/${slug}`))) as CollectionEntry<C> | undefined;
}

/** True when an English (or other) page shows a Georgian entry because its translation is missing. */
export const isUntranslated = (entry: { id: string }, lang: Lang) => lang !== defaultLang && !entry.id.startsWith(`${lang}/`);

export async function getSettings(lang: Lang = defaultLang) {
  const entry = (lang !== defaultLang && (await findEntry('settings', lang))) || (await getEntry('settings', defaultLang));
  if (!entry) throw new Error(`Missing src/content/settings/${defaultLang}.yaml`);
  return entry.data;
}

type PageKey = 'homePage' | 'aboutPage' | 'privacyPage' | 'pricePage' | 'faqPage' | 'questionsPage' | 'articlesPage' | 'clubsPage';

/** An editorial page text (philosophy) from pages/<lang>/<name>.md, for render(). */
export async function getEditorial(name: 'philosophy', lang: Lang = defaultLang) {
  const entry = (lang !== defaultLang && (await findEntry('editorialPages', `${lang}/${name}`))) || (await getEntry('editorialPages', `${defaultLang}/${name}`));
  if (!entry) throw new Error(`Missing src/content/pages/${defaultLang}/${name}.md`);
  return entry;
}
export async function getPage<C extends PageKey>(collection: C, lang: Lang = defaultLang): Promise<CollectionEntry<C>['data']> {
  const name = PAGE_FILES[collection];
  const entry = ((lang !== defaultLang && (await findEntry(collection as PageKey, `${lang}/${name}`))) ||
    (await getEntry(collection as PageKey, `${defaultLang}/${name}`))) as CollectionEntry<C> | undefined;
  if (!entry) throw new Error(`Missing src/content/pages/${defaultLang}/${name}.yaml`);
  return entry.data;
}

const PAGE_FILES: Record<PageKey, string> = { homePage: 'home', aboutPage: 'about', privacyPage: 'privacy', pricePage: 'price', faqPage: 'faq', questionsPage: 'questions', articlesPage: 'articles', clubsPage: 'clubs' };

/** Which page-copy file each page uses (path without language prefix → collection). Used for the "not translated" note. */
const ROUTE_FILES: Record<string, PageKey | 'philosophy'> = {
  '/': 'homePage', '/about': 'aboutPage', '/privacy': 'privacyPage', '/price': 'pricePage', '/faq': 'faqPage',
  '/questions': 'questionsPage', '/articles': 'articlesPage', '/clubs': 'clubsPage', '/philosophy': 'philosophy',
};

/** True when the page at `path` (no language prefix) has no translation of its page-copy file in `lang`. */
export async function isPageUntranslated(path: string, lang: Lang): Promise<boolean> {
  if (lang === defaultLang) return false;
  const key = ROUTE_FILES[path.replace(/\/$/, '') || '/'];
  if (!key) return false;
  if (key === 'philosophy') return !(await findEntry('editorialPages', `${lang}/philosophy`));
  return !(await findEntry(key, `${lang}/${PAGE_FILES[key]}`));
}

/** The slug part of an entry id: "ka/network-history" → "network-history". */
export const slugOf = (id: string) => id.split('/').slice(1).join('/');

/* ---------- Photos ---------- */
const files = import.meta.glob<{ default: ImageMetadata }>('/src/assets/photos/*.{jpg,jpeg,png,webp,avif}', { eager: true });

/** A photo by id. `alt` is in `lang` (`alt_en` in photos.yaml for English; the Georgian `alt` if it is missing). */
export async function getPhoto(id: string, lang: Lang = defaultLang) {
  const entry = await getEntry('photos', id);
  if (!entry) throw new Error(`Photo "${id}" is not listed in src/content/photos.yaml`);
  const mod = files[`/src/assets/photos/${entry.data.file}`];
  if (!mod) throw new Error(`Photo file src/assets/photos/${entry.data.file} not found (photo id "${id}")`);
  const alt = (lang === 'en' && entry.data.alt_en) || entry.data.alt;
  return { src: mod.default, alt, consent: entry.data.consent };
}
