import { describe, expect, it } from 'vitest';
import { AUTHORS, NOTES, THEMES, allRefs, authorOf, parseRef } from '@/content/versets-themes';
import TEXTS from '@/content/versets-textes.json';

const VERSES = TEXTS.verses as unknown as Record<string, [number, string][]>;
// Torah de l'EBNM : de la Genèse au 2e livre des Chroniques (39 livres de la Bible hébraïque).
const TANAKH = new Set(Object.keys(TEXTS.books));

describe('versets par thème', () => {
  it('chaque passage a son texte, son historique et un auteur connu', () => {
    for (const ref of allRefs()) {
      const p = parseRef(ref);
      expect(TANAKH.has(p.book), ref).toBe(true);
      expect(VERSES[ref]?.length, ref).toBe(p.v2 - p.v1 + 1);
      expect(NOTES[ref], ref).toBeTruthy();
      expect(AUTHORS[authorOf(ref)], ref).toBeTruthy();
    }
  });

  it('aucun historique orphelin, aucun thème vide, identifiants uniques', () => {
    const used = new Set(allRefs());
    expect(Object.keys(NOTES).filter((r) => !used.has(r))).toEqual([]);
    expect(THEMES.every((t) => t.refs.length > 0)).toBe(true);
    expect(new Set(THEMES.map((t) => t.id)).size).toBe(THEMES.length);
  });

  it('respecte les règles d’écriture du site', () => {
    const all = JSON.stringify({ NOTES, THEMES, AUTHORS });
    expect(all).not.toMatch(/kas[eé]s[eé]/i);
    // Le Prophète est toujours nommé
    for (const note of Object.values(NOTES)) {
      if (/Prophète D/.test(note)) expect(note).toContain('Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac');
    }
  });
});
