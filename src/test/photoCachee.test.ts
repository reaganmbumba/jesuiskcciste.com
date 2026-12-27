import { describe, expect, it } from 'vitest';
import { applyAnswer, dealQuestions, HIDDEN_POOL, pointsFor, revealOrder, TILES } from '@/features/games/photoCachee';
import { seeded } from '@/features/games/unicite';

describe('jeu La photo cachée', () => {
  it('ouvre chaque case une seule fois, le visage en dernier', () => {
    const order = revealOrder(seeded(42));
    expect(order).toHaveLength(TILES);
    expect(new Set(order).size).toBe(TILES);
    // Le visage (colonne 2, rangée 1 → case 6) fait partie des dernières cases.
    expect(order.slice(-4)).toContain(6);
  });

  it('tire toutes les questions, sans doublon, avec la bonne réponse mélangée', () => {
    const deck = dealQuestions(7);
    expect(deck).toHaveLength(HIDDEN_POOL.length);
    expect(new Set(deck.map((c) => c.question.q.fr)).size).toBe(HIDDEN_POOL.length);
    for (const c of deck) expect([...c.order].sort()).toEqual(c.question.options.map((_, i) => i));
    expect(deck.slice(0, 3).map((c) => c.question.theme).sort()).toEqual(['appel', 'kccisme', 'vie']);
  });

  it('les questions nomment le Prophète par son nom entier', () => {
    for (const q of HIDDEN_POOL) {
      if (/Prophète/.test(q.q.fr)) expect(q.q.fr).toContain('DIZOLELE-MPUNGU WAFIDUSWA Isaac');
    }
  });

  it('compte 50 à 100 points par bonne réponse, -20 par erreur, jamais sous 0, 2 000 au plus', () => {
    expect(pointsFor(1)).toBe(50);
    expect(pointsFor(3)).toBe(70);
    expect(pointsFor(20)).toBe(100);
    expect(applyAnswer(10, false, 0)).toBe(0);
    let s = 0;
    for (let i = 1; i <= TILES; i++) s = applyAnswer(s, true, i);
    expect(s).toBeLessThanOrEqual(2000);
    expect(s % 10).toBe(0);
  });
});
