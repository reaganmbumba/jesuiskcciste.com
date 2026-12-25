import { describe, expect, it } from 'vitest';
import { UNICITE_QUESTIONS } from '@/content/jeu-unicite-dieu';
import { dealCards, pointsFor, starsFor } from '@/features/games/unicite';

describe('jeu Un seul Dieu', () => {
  it('chaque question a trois réponses et des textes dans les trois langues', () => {
    for (const q of UNICITE_QUESTIONS) {
      expect(q.options.length).toBe(3);
      for (const t of [q.q, q.explain, q.ref, ...q.options]) for (const v of [t.fr, t.en, t.pt]) expect(v.trim().length).toBeGreaterThan(0);
    }
  });
  it('n’écrit jamais « le Prophète » sans son nom', () => {
    for (const q of UNICITE_QUESTIONS) for (const t of [q.q, q.explain, ...q.options]) {
      const m = t.fr.match(/Prophète(?! DIZOLELE)/g) ?? [];
      // « Le Prophète » seul n’est permis que comme mauvaise réponse courte.
      if (m.length) expect(q.options.some((o) => o.fr === t.fr) && q.options.indexOf(t) > 0).toBe(true);
    }
  });
  it('distribue 12 cartes différentes de tous les thèmes, de façon reproductible', () => {
    const a = dealCards(42);
    expect(a.length).toBe(12);
    expect(new Set(a.map((c) => c.question)).size).toBe(12);
    expect(new Set(a.map((c) => c.question.theme)).size).toBe(5);
    expect(dealCards(42).map((c) => c.question.q.fr)).toEqual(a.map((c) => c.question.q.fr));
    for (const c of a) expect([...c.order].sort()).toEqual([0, 1, 2]);
  });
  it('compte les points avec le bonus de série', () => {
    expect(pointsFor(false, 3)).toBe(0);
    expect(pointsFor(true, 1)).toBe(10);
    expect(pointsFor(true, 3)).toBe(20);
    expect(pointsFor(true, 10)).toBe(30);
    expect(starsFor(12, 12)).toBe(3);
    expect(starsFor(8, 12)).toBe(2);
    expect(starsFor(0, 12)).toBe(0);
  });
});
