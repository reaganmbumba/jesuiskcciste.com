import { describe, expect, it } from 'vitest';
import {
  MAX_GAP_TILES, MAX_RISE_TILES, PLAYER_H, ROUTE, SCROLLS_PER_LEVEL, TILE, buildLevel, jumpReach, newPlayer, stepPlayer,
} from '@/features/games/messenger';

describe('jeu L’aventure du messager', () => {
  it('le saut passe les plus grands trous et les plus hautes marches', () => {
    const { height, distance } = jumpReach();
    expect(height).toBeGreaterThan((MAX_RISE_TILES + 0.8) * TILE);
    expect(distance).toBeGreaterThan((MAX_GAP_TILES + 1) * TILE);
  });

  it('part de Muanda et passe par des paroisses de RD Congo', () => {
    expect(ROUTE[0].name).toBe('Section autonome KCC (Muanda)');
    expect(ROUTE[1].name).toBe('Paroisse de Pika Pende');
    expect(ROUTE.length).toBeGreaterThan(20);
    expect(ROUTE.every((p) => p.country === 'rdc')).toBe(true);
  });

  it('chaque trajet est le même pour tous, a 3 parchemins et une arrivée', () => {
    for (let i = 0; i < 30; i++) {
      const a = buildLevel(i, 66, 20);
      const b = buildLevel(i, 66, 20);
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
      expect(a.scrolls).toHaveLength(SCROLLS_PER_LEVEL);
      expect(a.goalX).toBeLessThan(a.length);
      expect(a.to.name).not.toBe(a.from.name);
    }
  });

  it('sans plateforme, aucun trou ne dépasse 3 cases ni aucune marche 2 cases', () => {
    for (let i = 0; i < 30; i++) {
      const lv = buildLevel(i, 66, 20);
      const ground = lv.solids.filter((s) => s.kind === 'ground').sort((x, y) => x.x - y.x);
      for (let k = 1; k < ground.length; k++) {
        const gap = (ground[k].x - (ground[k - 1].x + ground[k - 1].w)) / TILE;
        const bridged = lv.solids.some((s) => s.kind !== 'ground' && s.x >= ground[k - 1].x + ground[k - 1].w - TILE && s.x < ground[k].x);
        if (!bridged) expect(gap).toBeLessThanOrEqual(MAX_GAP_TILES);
        else expect(gap).toBeLessThanOrEqual(7);
        expect((ground[k - 1].y - ground[k].y) / TILE).toBeLessThanOrEqual(MAX_RISE_TILES);
      }
    }
  });

  it('le messager tient sur le sol, avance et saute', () => {
    const lv = buildLevel(0, 66, 20);
    const p = newPlayer(lv);
    const y0 = p.y;
    for (let i = 0; i < 30; i++) stepPlayer(p, lv, { left: false, right: true, jump: false }, false);
    expect(p.y).toBe(y0);
    expect(p.x).toBeGreaterThan(lv.spawn.x + 50);
    const ev = stepPlayer(p, lv, { left: false, right: true, jump: true }, true);
    expect(ev).toContain('jump');
    for (let i = 0; i < 10; i++) stepPlayer(p, lv, { left: false, right: true, jump: true }, false);
    expect(p.y).toBeLessThan(y0 - PLAYER_H);
  });
});
