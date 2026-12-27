import { describe, expect, it } from 'vitest';
import { CONTEST, prizePlan } from '@/content/concours-paroisses';
import { DUEL_PARISHES } from '@/features/games/duel';

describe('concours des paroisses', () => {
  it('toutes les paroisses : 175 × 20 $ = 3 500 $', () => {
    const p = prizePlan(DUEL_PARISHES.length);
    expect(DUEL_PARISHES.length).toBe(175);
    expect(p.pot).toBe(3500);
    expect(p.prizes).toEqual([1750, 1050, 700]);
  });
  it('la somme des prix égale ce qui est distribué', () => {
    const p = prizePlan(7, { ...CONTEST, organizerShare: 0.1, prizeShares: [0.5, 0.3, 0.2] });
    expect(p.pot).toBe(140);
    expect(p.organizer).toBe(14);
    expect(p.prizes[0] + p.prizes[1] + p.prizes[2]).toBeCloseTo(p.distributed, 2);
  });
  it('les parts des prix font 100 %', () => {
    expect(CONTEST.prizeShares.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 6);
  });
});
