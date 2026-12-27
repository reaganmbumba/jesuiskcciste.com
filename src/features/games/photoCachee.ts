import { APPEL_QUESTIONS, KCCISME_QUESTIONS, VIE_QUESTIONS, type DuelQuestion } from '@/content/jeu-duel-questions-kcc';
import { seeded, shuffle } from './unicite';

/**
 * « La photo cachée » (/jeux/photo-cachee) : la photo du Prophète
 * DIZOLELE-MPUNGU WAFIDUSWA Isaac est couverte de cases dorées. Chaque bonne
 * réponse (vie du Prophète, « Mon Appel », KCCisme) ouvre une case, jusqu'à
 * la photo entière. La photo n'est jamais déformée ni frappée : les cases
 * s'effacent doucement.
 */
export const COLS = 4;
export const ROWS = 5;
export const TILES = COLS * ROWS;

/** Une bonne réponse vaut 50 points, +10 par bonne réponse d'affilée (100 au plus). Une erreur retire 20 points. */
export const POINTS_CORRECT = 50;
export const STREAK_STEP = 10;
export const MAX_STREAK_BONUS = 50;
export const WRONG_PENALTY = 20;

/** Le visage (au centre haut de la photo) se découvre en dernier. */
const FACE = { x: 0.55, y: 0.34 };

/** Points d'une bonne réponse ; `streak` = bonnes réponses d'affilée, celle-ci comprise. */
export const pointsFor = (streak: number) => POINTS_CORRECT + Math.min(MAX_STREAK_BONUS, Math.max(0, streak - 1) * STREAK_STEP);

/** Score après une réponse, jamais en dessous de 0. */
export const applyAnswer = (score: number, right: boolean, streak: number) => (right ? score + pointsFor(streak) : Math.max(0, score - WRONG_PENALTY));

/** Ordre d'ouverture des cases : des bords vers le visage, avec un peu de hasard. */
export function revealOrder(random: () => number): number[] {
  const tiles = Array.from({ length: TILES }, (_, i) => {
    const cx = ((i % COLS) + 0.5) / COLS;
    const cy = (Math.floor(i / COLS) + 0.5) / ROWS;
    const d = Math.hypot(cx - FACE.x, (cy - FACE.y) * 1.3);
    return { i, k: d + random() * 0.22 };
  });
  return tiles.sort((a, b) => b.k - a.k).map((t) => t.i);
}

export interface HiddenQuestion {
  question: DuelQuestion;
  /** Ordre d'affichage des réponses : indices dans question.options (0 = la bonne). */
  order: number[];
}

/** Questions tirées de la vie du Prophète, de « Mon Appel » et du KCCisme (toutes ont leur source). */
export const HIDDEN_POOL: DuelQuestion[] = [...VIE_QUESTIONS, ...APPEL_QUESTIONS, ...KCCISME_QUESTIONS];

/** Pioche mélangée : les thèmes alternent (vie, Mon Appel, KCCisme…). */
export function dealQuestions(seed: number, pool: DuelQuestion[] = HIDDEN_POOL): HiddenQuestion[] {
  const random = seeded(seed);
  const byTheme = new Map<string, DuelQuestion[]>();
  for (const q of pool) byTheme.set(q.theme, [...(byTheme.get(q.theme) ?? []), q]);
  const queues = [...byTheme.values()].map((list) => shuffle(list, random));
  const out: HiddenQuestion[] = [];
  while (queues.some((q) => q.length)) {
    for (const q of queues) {
      const next = q.pop();
      if (next) out.push({ question: next, order: shuffle(next.options.map((_, i) => i), random) });
    }
  }
  return out;
}
