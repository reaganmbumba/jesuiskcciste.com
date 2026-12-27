import { parseRef } from '@/content/versets-themes';
import TEXTS from '@/content/versets-textes.json';

export type BookInfo = { qui: string; quand: string; aQui: string; pourquoi: string };
export const BOOKS = TEXTS.books as Record<string, { name: string; section: string }>;
export const LIVRES = (TEXTS.livres ?? {}) as Record<string, BookInfo>;
export const VERSES = TEXTS.verses as unknown as Record<string, [number, string][]>;
export const SITE = 'https://jesuiskcciste.com';

export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ');

export function refLabel(ref: string): string {
  const p = parseRef(ref);
  return `${BOOKS[p.book]?.name ?? p.book} ${p.chapter}:${p.v1}${p.v2 !== p.v1 ? `-${p.v2}` : ''}`;
}
export const verseText = (ref: string) => (VERSES[ref] ?? []).map(([, t]) => t).join(' ');
