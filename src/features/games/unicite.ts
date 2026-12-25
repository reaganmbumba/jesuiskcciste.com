import { CARDS_PER_GAME, UNICITE_QUESTIONS, type UniciteQuestion, type UniciteTheme } from '@/content/jeu-unicite-dieu';

/** Points d'une bonne réponse, et bonus par bonne réponse d'affilée (plafonné). */
export const POINTS_CORRECT = 10;
export const STREAK_BONUS = 5;
export const MAX_STREAK_BONUS = 20;

export interface UniciteCard {
  question: UniciteQuestion;
  /** Ordre d'affichage des réponses : indices dans question.options (0 = la bonne). */
  order: number[];
}

/** Générateur pseudo-aléatoire reproductible (mulberry32). */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(list: T[], random: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Tire les cartes d'une partie : des questions de chaque thème (à tour de rôle),
 * puis mélange les cartes et l'ordre des réponses.
 */
export function dealCards(seed: number, count = CARDS_PER_GAME, pool: UniciteQuestion[] = UNICITE_QUESTIONS): UniciteCard[] {
  const random = seeded(seed);
  const byTheme = new Map<UniciteTheme, UniciteQuestion[]>();
  for (const q of shuffle(pool, random)) byTheme.set(q.theme, [...(byTheme.get(q.theme) ?? []), q]);
  const groups = shuffle([...byTheme.values()], random);
  const picked: UniciteQuestion[] = [];
  for (let round = 0; picked.length < Math.min(count, pool.length); round++) {
    for (const g of groups) if (g[round] && picked.length < count) picked.push(g[round]);
  }
  return shuffle(picked, random).map((question) => ({ question, order: shuffle(question.options.map((_, i) => i), random) }));
}

/** Points gagnés pour une réponse, selon la série de bonnes réponses en cours (1 = première). */
export function pointsFor(correct: boolean, streak: number): number {
  if (!correct) return 0;
  return POINTS_CORRECT + Math.min(MAX_STREAK_BONUS, STREAK_BONUS * Math.max(0, streak - 1));
}

/** Étoiles de fin de partie. */
export function starsFor(correct: number, total: number): number {
  const r = total ? correct / total : 0;
  return r >= 0.9 ? 3 : r >= 0.6 ? 2 : r > 0 ? 1 : 0;
}
