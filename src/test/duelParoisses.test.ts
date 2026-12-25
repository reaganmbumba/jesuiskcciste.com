import { beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { BIBLE_QUESTIONS, BIBLE_PER_GAME, KCC_QUESTIONS, MAX_SCORE, QUESTIONS_PER_GAME, drawRounds, pointsFor } from '@/content/jeu-duel-paroisses';
import { DUEL_PARISHES, computeParishRanking, guessParish, isOfficialParishValue, parishRanking, searchParishes } from '@/features/games/duel';
import { resetDemoScores, saveScore } from '@/features/games/scores';

describe('Le duel des paroisses', () => {
  beforeEach(() => { resetDemoScores(); localStorage.clear(); });

  it('a des questions traduites, à 3 réponses, et assez de questions', () => {
    expect(BIBLE_QUESTIONS.length).toBeGreaterThanOrEqual(20);
    expect(KCC_QUESTIONS.length).toBeGreaterThanOrEqual(40);
    for (const q of [...BIBLE_QUESTIONS, ...KCC_QUESTIONS]) {
      expect(q.options).toHaveLength(3);
      for (const t of [q.q, q.explain, ...q.options]) for (const v of [t.fr, t.en, t.pt]) expect(v.trim().length).toBeGreaterThan(0);
    }
    expect(new Set(BIBLE_QUESTIONS.map((q) => q.q.fr)).size).toBe(BIBLE_QUESTIONS.length);
  });

  it('tire 10 questions différentes, dont 4 sur la Bible, avec la bonne réponse retrouvée', () => {
    for (let k = 0; k < 20; k++) {
      const rounds = drawRounds();
      expect(rounds).toHaveLength(QUESTIONS_PER_GAME);
      expect(rounds.filter((r) => r.question.theme === 'bible')).toHaveLength(BIBLE_PER_GAME);
      expect(new Set(rounds.map((r) => r.question.q.fr)).size).toBe(QUESTIONS_PER_GAME);
      for (const r of rounds) expect(r.options[r.correct]).toBe(r.question.options[0]);
    }
  });

  it('donne 10 à 20 points par bonne réponse, 200 au plus', () => {
    expect(pointsFor(15)).toBe(20);
    expect(pointsFor(3.7)).toBe(13);
    expect(pointsFor(0)).toBe(10);
    expect(MAX_SCORE).toBe(200);
  });

  it('retrouve la paroisse officielle à partir de ce que les joueurs écrivent', () => {
    expect(guessParish('PIKA PENDE')?.name).toBe('Paroisse de Pika Pende');
    expect(guessParish('Paroisse de pika')?.name).toBe('Paroisse de Pika Pende');
    expect(guessParish('P/ KCC')).toBeNull();
    expect(searchParishes('pika').map((p) => p.name)).toContain('Paroisse de Pika Pende');
    expect(searchParishes('gabon')).toHaveLength(0);
    expect(DUEL_PARISHES.every((p) => p.parish.kind === 'paroisse' || p.parish.kind === 'section')).toBe(true);
    expect(searchParishes('hoje').map((p) => p.name)).toContain('Paroisse de Hoje-Ye-Henda');
    expect(new Set(DUEL_PARISHES.map((p) => p.value)).size).toBe(DUEL_PARISHES.length);
    expect(isOfficialParishValue('Paroisse de Matete (Kinshasa)')).toBe(true);
    expect(isOfficialParishValue('Matete')).toBe(false);
  });

  it('additionne le meilleur score de chaque joueur par paroisse', async () => {
    const pika = 'Paroisse de Pika Pende (Kongo Central)';
    const matete = 'Paroisse de Matete (Kinshasa)';
    await saveScore('duel-paroisses', { name: 'Ana', parish: pika }, 120, 1, { hits: 8, bestCombo: 4 });
    await saveScore('duel-paroisses', { name: 'ana', parish: pika }, 150, 1, { hits: 9, bestCombo: 5 });
    await saveScore('duel-paroisses', { name: 'Ben', parish: pika }, 60, 1, { hits: 5, bestCombo: 2 });
    await saveScore('duel-paroisses', { name: 'Cé', parish: matete }, 190, 1, { hits: 10, bestCombo: 10 });
    const ranking = await parishRanking();
    expect(ranking).toEqual([
      { parish: pika, total: 210, players: 2, best: 150 },
      { parish: matete, total: 190, players: 1, best: 190 },
    ]);
    expect(computeParishRanking([], 5)).toEqual([]);
  });

  it('le SQL connaît toutes les paroisses officielles', () => {
    const sql = readFileSync('supabase/migrations/20261225000002_duel_paroisses.sql', 'utf8');
    for (const p of DUEL_PARISHES) expect(sql).toContain(`'${p.value.replace(/'/g, "''")}'`);
  });
});
