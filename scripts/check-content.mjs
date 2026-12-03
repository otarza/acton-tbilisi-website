#!/usr/bin/env node
/**
 * Content checks that the Astro schema can't do on its own. Runs in CI on every pull request.
 *   node scripts/check-content.mjs                → errors fail the run, warnings are printed
 *   node scripts/check-content.mjs --placeholders → list every piece of unconfirmed placeholder content
 *   node scripts/check-content.mjs --strict       → also fail on warnings (use before launch)
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from 'yaml';

const ROOT = new URL('..', import.meta.url).pathname;
const CONTENT = join(ROOT, 'src/content');
const PHOTOS_DIR = join(ROOT, 'src/assets/photos');
const args = new Set(process.argv.slice(2));
const errors = [];
const warnings = [];
const placeholders = [];

const walk = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const rel = (p) => relative(ROOT, p);

function readData(file) {
  const text = readFileSync(file, 'utf8');
  if (file.endsWith('.md')) {
    const m = text.match(/^---\n([\s\S]*?)\n---/);
    if (!m) { errors.push(`${rel(file)}: missing frontmatter (--- block at the top)`); return { data: null, text }; }
    try { return { data: parse(m[1]), text }; } catch (e) { errors.push(`${rel(file)}: frontmatter is not valid YAML: ${e.message.split('\n')[0]}. Tip: put text in "double quotes".`); return { data: null, text }; }
  }
  try { return { data: parse(text), text }; } catch (e) { errors.push(`${rel(file)}: not valid YAML: ${e.message.split('\n')[0]}. Tip: put text in "double quotes".`); return { data: null, text }; }
}

/* ---- Photo register ---- */
const register = readData(join(CONTENT, 'photos.yaml')).data ?? [];
const photoIds = new Set(register.map((p) => p.id));
for (const p of register) {
  if (!existsSync(join(PHOTOS_DIR, p.file))) errors.push(`photos.yaml: "${p.id}" points to missing file src/assets/photos/${p.file}`);
  if (p.consent === 'pending') warnings.push(`photo "${p.id}" has consent: pending — get written parental consent before launch (law №3144)`);
  if (!p.alt || p.alt.length < 8) errors.push(`photos.yaml: "${p.id}" needs a real alt text (describe the photo in Georgian)`);
}
for (const f of existsSync(PHOTOS_DIR) ? readdirSync(PHOTOS_DIR) : []) {
  if (/\.(jpe?g|png|webp|avif)$/i.test(f) && !register.some((p) => p.file === f)) errors.push(`src/assets/photos/${f} is not listed in src/content/photos.yaml`);
}

/** For a translation file, the Georgian file it translates; undefined for a Georgian (source) file. */
function translationSource(file) {
  const r = relative(CONTENT, file);
  if (r === 'settings/en.yaml') return join(CONTENT, 'settings/ka.yaml');
  if (r === 'photos/en.yaml') return join(CONTENT, 'photos.yaml');
  const m = r.match(/^([^/]+)\/en\/(.+)$/);
  return m ? join(CONTENT, m[1], 'ka', m[2]) : undefined;
}

/* ---- All content files ---- */
const numbers = new Map();
const CLUB_CATEGORIES = ['create', 'tech', 'bizsport']; // keep in sync with CLUB_CATEGORIES in src/content.config.ts
const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const TOPICS = ['method', 'life', 'quests', 'clubs', 'parents', 'acton']; // keep in sync with ARTICLE_TOPICS in src/content.config.ts
for (const file of walk(CONTENT)) {
  if (!/\.(md|ya?ml)$/.test(file) || file.endsWith('photos.yaml')) continue;
  const { data, text } = readData(file);
  if (!data) continue;

  // translations (src/content/<folder>/en/…, settings/en.yaml, photos/en.yaml): only texts, checked against their
  // Georgian file when the site builds. Here: every translation must have a Georgian original. See docs/I18N.md.
  const tr = translationSource(file);
  if (tr) {
    if (!existsSync(tr)) errors.push(`${rel(file)}: there is no Georgian file ${rel(tr)} to translate (a translation must have the same file name as its Georgian original)`);
    continue;
  }

  // photo references anywhere in the data
  const refs = [...JSON.stringify(data).matchAll(/"(?:photo|cover)":"([^"]+)"/g)].map((m) => m[1]);
  for (const r of refs) if (!photoIds.has(r)) errors.push(`${rel(file)}: photo "${r}" is not in src/content/photos.yaml`);

  // placeholders: `placeholder: true` anywhere + [დასაზუსტებელია] markers + [№]-style gaps
  const count = (text.match(/placeholder: true/g) || []).length;
  if (count) placeholders.push(`${rel(file)} (${count}×)`);
  if (text.includes('[დასაზუსტებელია]')) warnings.push(`${rel(file)}: contains [დასაზუსტებელია] (unconfirmed fact)`);
  if (/\[№\]/.test(text)) warnings.push(`${rel(file)}: contains an unfilled [№]`);

  // weekly questions: unique numbers per locale
  const m = rel(file).match(/^src\/content\/questions\/(\w+)\//);
  if (m && data.number != null) {
    const key = `${m[1]}:${data.number}`;
    if (numbers.has(key)) errors.push(`${rel(file)}: question number ${data.number} is also used by ${numbers.get(key)}`);
    numbers.set(key, rel(file));
  }

  // articles: author must be a team file, topics from the fixed list
  const am = rel(file).match(/^src\/content\/articles\/(\w+)\//);
  if (am) {
    if (!data.author || !existsSync(join(CONTENT, 'team', am[1], `${data.author}.md`))) {
      errors.push(`${rel(file)}: author "${data.author}" is not a file in src/content/team/${am[1]}/ (write the file name without .md, e.g. salome-davituliani)`);
    }
    for (const tp of data.topics ?? []) if (!TOPICS.includes(tp)) errors.push(`${rel(file)}: topic "${tp}" is not one of: ${TOPICS.join(', ')}`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*\.md$/.test(file.split('/').pop())) errors.push(`${rel(file)}: file name must be latin lowercase with dashes (it becomes the URL)`);
    if (data.titleAccent && !String(data.title).includes(data.titleAccent)) errors.push(`${rel(file)}: titleAccent "${data.titleAccent}" must be a part of the title`);
  }

  // clubs: category from the fixed list, weekdays 0–4, URL-safe file name, readable colour pair
  const cm = rel(file).match(/^src\/content\/clubs\/(\w+)\//);
  if (cm) {
    if (!CLUB_CATEGORIES.includes(data.category)) errors.push(`${rel(file)}: category "${data.category}" is not one of: ${CLUB_CATEGORIES.join(', ')}`);
    if (data.status !== 'forming' && !(data.days ?? []).length) errors.push(`${rel(file)}: an active club needs its weekdays in days (or status: forming while the group is being formed)`);
    for (const d of data.days ?? []) if (!Number.isInteger(d) || d < 0 || d > 4) errors.push(`${rel(file)}: days must be numbers 0–4 (0 = Monday … 4 = Friday), got "${d}"`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*\.md$/.test(file.split('/').pop())) errors.push(`${rel(file)}: file name must be latin lowercase with dashes (it becomes the URL /clubs/<name>)`);
    const { bg, fg } = data.colors ?? {};
    if (bg && fg && contrast(bg, fg) < 4.5) errors.push(`${rel(file)}: colours ${fg} on ${bg} are hard to read (contrast ${contrast(bg, fg).toFixed(1)}:1, need 4.5:1)`);
  }

  // testimonials need approval before they leave placeholder state
  if (rel(file).startsWith('src/content/testimonials/') && data.placeholder === false && data.approved !== true) {
    errors.push(`${rel(file)}: placeholder is false but approved is not true — a parent must approve the exact quote`);
  }
}

if (args.has('--placeholders')) {
  console.log(`\nFiles with placeholder content (${placeholders.length}):\n  ` + placeholders.join('\n  '));
  console.log('\nRemove "placeholder: true" from a block once the school confirms it. Full list of open questions: docs/OPEN-QUESTIONS.md\n');
}
for (const w of warnings) console.warn(`⚠  ${w}`);
for (const e of errors) console.error(`✖  ${e}`);
console.log(`\ncheck-content: ${errors.length} error(s), ${warnings.length} warning(s), ${placeholders.length} file(s) with placeholders.`);
if (errors.length || (args.has('--strict') && (warnings.length || placeholders.length))) process.exit(1);
