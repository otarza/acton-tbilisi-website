#!/usr/bin/env node
/**
 * Translation status: what still needs translating into English, and which translations are behind their Georgian
 * original. Read-only; never fails the build (untranslated content shows in Georgian with a note). See docs/I18N.md.
 *
 *   npm run translations            → summary + lists
 *   npm run translations -- --short → one line per problem file (for the assistant / CI summary)
 *
 * "Behind" = the Georgian file was changed (last git commit, or uncommitted edits) after its translation.
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { execFileSync } from 'node:child_process';
import { parse } from 'yaml';

const ROOT = new URL('..', import.meta.url).pathname;
const CONTENT = join(ROOT, 'src/content');
const LANG = 'en';
const short = process.argv.includes('--short');

const walk = (dir) => (existsSync(dir) ? readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)])) : []);
const rel = (p) => relative(ROOT, p);

/** Every Georgian source file and where its translation lives. */
function pairs() {
  const out = [{ source: join(CONTENT, 'settings/ka.yaml'), target: join(CONTENT, `settings/${LANG}.yaml`) }];
  for (const folder of readdirSync(CONTENT)) {
    const ka = join(CONTENT, folder, 'ka');
    if (!existsSync(ka) || !statSync(ka).isDirectory()) continue;
    for (const source of walk(ka)) {
      if (!/\.(md|ya?ml)$/.test(source)) continue;
      out.push({ source, target: join(CONTENT, folder, LANG, relative(ka, source)) });
    }
  }
  return out;
}

/** Time of the last change: uncommitted edits count as now, otherwise the last commit that touched the file. */
function changedAt(file) {
  try {
    const dirty = execFileSync('git', ['status', '--porcelain', '--', file], { cwd: ROOT, encoding: 'utf8' }).trim();
    if (dirty) return Date.now();
    const iso = execFileSync('git', ['log', '-1', '--format=%cI', '--', file], { cwd: ROOT, encoding: 'utf8' }).trim();
    return iso ? Date.parse(iso) : Date.now();
  } catch {
    return statSync(file).mtimeMs;
  }
}

function data(file) {
  const text = readFileSync(file, 'utf8');
  try {
    if (file.endsWith('.md')) return parse(text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '') ?? {};
    return parse(text) ?? {};
  } catch {
    return {};
  }
}

/** Lists of objects whose length differs: the site shows them in Georgian (src/lib/content.ts → mergeTranslation). */
function listMismatches(source, tr, path = '') {
  const found = [];
  if (Array.isArray(source) && Array.isArray(tr)) {
    if (source.some((x) => x && typeof x === 'object') && source.length !== tr.length) found.push(`${path || '(list)'}: ${source.length} items in Georgian, ${tr.length} in English`);
    else source.forEach((x, i) => tr[i] !== undefined && found.push(...listMismatches(x, tr[i], `${path}[${i}]`)));
  } else if (source && tr && typeof source === 'object' && typeof tr === 'object') {
    for (const k of Object.keys(tr)) if (k in source) found.push(...listMismatches(source[k], tr[k], path ? `${path}.${k}` : k));
  }
  return found;
}

const missing = [];
const behind = [];
const lists = [];
for (const { source, target } of pairs()) {
  if (!existsSync(target)) { missing.push(rel(source)); continue; }
  if (changedAt(source) > changedAt(target)) behind.push(`${rel(target)}  (Georgian: ${rel(source)})`);
  for (const m of listMismatches(data(source), data(target))) lists.push(`${rel(target)} → ${m}`);
}

// Photo alt texts: src/content/photos/en.yaml (portraits are translated automatically).
const register = parse(readFileSync(join(CONTENT, 'photos.yaml'), 'utf8')) ?? [];
const altFile = join(CONTENT, `photos/${LANG}.yaml`);
const alts = existsSync(altFile) ? parse(readFileSync(altFile, 'utf8')) ?? {} : {};
const photos = register.filter((p) => !alts[p.id] && !/^პორტრეტი:/.test(p.alt)).map((p) => `${p.id}: "${p.alt}"`);

const total = pairs().length;
if (short) {
  for (const m of missing) console.log(`missing  ${m}`);
  for (const b of behind) console.log(`behind   ${b}`);
  for (const l of lists) console.log(`list     ${l}`);
  for (const p of photos) console.log(`alt      ${p}`);
} else {
  const section = (title, items, tip) => {
    if (!items.length) return;
    console.log(`\n${title} (${items.length}):`);
    for (const i of items) console.log(`  ${i}`);
    if (tip) console.log(`  → ${tip}`);
  };
  console.log(`English translations: ${total - missing.length} of ${total} files translated.`);
  section('Not translated yet (shown in Georgian on /en pages, with a note)', missing,
    'copy the file into the en/ folder next to it, keep only the texts and translate them (docs/I18N.md)');
  section('Georgian changed after the translation (check the English file says the same)', behind,
    'compare with `git log -p -- <Georgian file>`, update the English text, then commit both');
  section('Lists that no longer match (shown in Georgian until fixed)', lists,
    'give the English list the same number of items, in the same order, as the Georgian one');
  section(`Photos without an English alt text (src/content/photos/${LANG}.yaml)`, photos);
  if (!missing.length && !behind.length && !lists.length && !photos.length) console.log('Everything is translated and up to date.');
}
