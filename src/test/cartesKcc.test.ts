import { describe, expect, it } from 'vitest';
import { buildDeck, chanceHigher, judge, pointsFor, shuffledDeck } from '@/features/games/cartesKcc';

describe('cartes KCC', () => {
  it('a 54 cartes dont 2 Jokers', () => {
    const deck = buildDeck();
    expect(deck).toHaveLength(54);
    expect(deck.filter((c) => c.rank === 'JOKER')).toHaveLength(2);
    expect(new Set(deck.map((c) => c.id)).size).toBe(54);
    expect(shuffledDeck(42)).toHaveLength(54);
  });

  it('suit la hiérarchie : Joker > As > K > Q > J > 10 > … > 2', () => {
    const joker = { id: 'j', rank: 'JOKER' as const, suit: null };
    const king = { id: 'k', rank: 'K' as const, suit: 'hearts' as const };
    const queen = { id: 'q', rank: 'Q' as const, suit: 'spades' as const };
    const two = { id: '2', rank: '2' as const, suit: 'clubs' as const };
    expect(judge(queen, king, 'higher')).toBe('right');
    expect(judge(king, joker, 'lower')).toBe('wrong');
    expect(judge(king, two, 'lower')).toBe('right');
    expect(judge(queen, { ...queen, id: 'q2' }, 'higher')).toBe('tie');
    expect(chanceHigher(joker, [king, queen])).toBe(0);
  });

  it('donne un bonus de série plafonné', () => {
    expect(pointsFor(1)).toBe(10);
    expect(pointsFor(2)).toBe(15);
    expect(pointsFor(10)).toBe(30);
  });
});
