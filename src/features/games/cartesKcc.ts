import { RANK_INFO, type CardRank } from '@/content/jeu-cartes-kcc';
import { seeded, shuffle } from '@/features/games/unicite';

export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';
export const SUITS: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];
export const SUIT_SYMBOL: Record<Suit, string> = { hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠' };
export const isRed = (s: Suit | null) => s === 'hearts' || s === 'diamonds';

export interface PlayingCard {
  id: string;
  rank: CardRank;
  /** null pour les deux Jokers. */
  suit: Suit | null;
}

export type Guess = 'higher' | 'lower';
export type Outcome = 'right' | 'wrong' | 'tie';

export const LIVES = 3;
export const POINTS_RIGHT = 10;
export const STREAK_BONUS = 5;
export const MAX_STREAK_BONUS = 20;

const NORMAL_RANKS: CardRank[] = ['A', 'K', 'Q', 'J', '10', '9', '8', '7', '6', '5', '4', '3', '2'];

/** Les 54 cartes : 4 couleurs × 13 valeurs + 2 Jokers. */
export function buildDeck(): PlayingCard[] {
  const deck: PlayingCard[] = [];
  for (const suit of SUITS) for (const rank of NORMAL_RANKS) deck.push({ id: `${rank}-${suit}`, rank, suit });
  deck.push({ id: 'JOKER-1', rank: 'JOKER', suit: null }, { id: 'JOKER-2', rank: 'JOKER', suit: null });
  return deck;
}

export function shuffledDeck(seed: number): PlayingCard[] {
  return shuffle(buildDeck(), seeded(seed));
}

export const valueOf = (c: PlayingCard) => RANK_INFO[c.rank].value;

/** Même force : égalité, la carte est offerte (ni point ni vie perdue). */
export function judge(current: PlayingCard, next: PlayingCard, guess: Guess): Outcome {
  const a = valueOf(current);
  const b = valueOf(next);
  if (a === b) return 'tie';
  return (b > a) === (guess === 'higher') ? 'right' : 'wrong';
}

/** Chances (0 à 1) que la carte suivante soit plus haute, d'après les cartes restantes. */
export function chanceHigher(current: PlayingCard, remaining: PlayingCard[]): number {
  if (!remaining.length) return 0;
  const v = valueOf(current);
  return remaining.filter((c) => valueOf(c) > v).length / remaining.length;
}

export function chanceLower(current: PlayingCard, remaining: PlayingCard[]): number {
  if (!remaining.length) return 0;
  const v = valueOf(current);
  return remaining.filter((c) => valueOf(c) < v).length / remaining.length;
}

export function pointsFor(streak: number): number {
  return POINTS_RIGHT + Math.min(MAX_STREAK_BONUS, Math.max(0, streak - 1) * STREAK_BONUS);
}
