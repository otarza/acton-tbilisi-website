/** Dates and names that are written differently per language. */
import { formatDateKa, genitiveFirstName } from '@/lib/georgian';
import type { Lang } from './ui';

const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "14 ნოემბერი, 2026" / "14 November 2026". */
export function formatDate(date: Date, lang: Lang): string {
  if (lang === 'ka') return formatDateKa(date);
  return `${date.getUTCDate()} ${MONTHS_EN[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** The author's first name in the possessive form (`ui.articles.allBy`, author page title): "სალომეს" / "Salome's". */
export function authorFirstName(fullName: string, lang: Lang): string {
  if (lang === 'ka') return genitiveFirstName(fullName);
  const first = fullName.trim().split(/\s+/)[0] ?? fullName;
  return first.endsWith('s') ? `${first}'` : `${first}'s`;
}
