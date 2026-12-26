/**
 * « L'aventure du messager » (/jeux/aventure-messager) : la logique du jeu,
 * sans dessin, pour pouvoir la tester.
 *
 * Un KCCiste ordinaire porte le message d'une paroisse à la suivante. Il
 * marche, saute, ramasse les trois parchemins du message et évite les trous,
 * les pierres qui roulent et les nuages de fausses paroles. Chaque trajet est
 * construit à partir de son numéro : il est le même pour tous les joueurs.
 *
 * Unités : pixels du monde, axe y vers le bas. Le monde fait WORLD_H de haut ;
 * le sol monte depuis le bas. Une image = 1/60 s.
 */
import { OFFICIAL_PARISHES, type OfficialParish } from '@/content/paroisses';

export const TILE = 32;
export const WORLD_ROWS = 12;
export const WORLD_H = WORLD_ROWS * TILE;
export const PLAYER_W = 20;
export const PLAYER_H = 30;
export const LIVES = 3;
export const SCROLLS_PER_LEVEL = 3;

export const PHYS = {
  gravity: 0.5,
  jump: 10.6,
  /** Relâcher le saut tôt donne un petit saut. */
  jumpCut: 0.45,
  run: 3.4,
  accel: 0.55,
  friction: 0.7,
  maxFall: 12,
  /** Quelques images après le bord où le saut marche encore. */
  coyote: 6,
  /** Un appui un peu trop tôt avant de toucher le sol compte quand même. */
  buffer: 7,
};

/** Plus grand trou laissé par le générateur, en cases (sans plateforme). */
export const MAX_GAP_TILES = 3;
/** Plus grande marche à monter, en cases. */
export const MAX_RISE_TILES = 2;

export interface Rect { x: number; y: number; w: number; h: number }
export interface Solid extends Rect {
  kind: 'ground' | 'platform' | 'moving';
  /** Plateforme mobile : va et vient entre ax et bx (bord gauche). */
  ax?: number; bx?: number; speed?: number; dir?: 1 | -1; dx?: number;
}
export interface Token { x: number; y: number; taken: boolean }
export interface Scroll { x: number; y: number; taken: boolean }
export interface Hazard extends Rect {
  kind: 'stone' | 'rumor';
  /** Pierre : va et vient entre a et b (x). Nuage : monte et descend entre a et b (y). */
  a: number; b: number; speed: number; dir: 1 | -1;
  /** Fausse parole portée par le nuage (indice dans la liste). */
  word: number;
  spin: number;
}
export interface Decor { kind: 'palm' | 'bush' | 'house'; x: number; ground: number; size: number }

export interface Level {
  index: number;
  from: OfficialParish;
  to: OfficialParish;
  /** Parole remise à l'arrivée (indice dans les paroles vraies). */
  message: number;
  length: number;
  solids: Solid[];
  tokens: Token[];
  scrolls: Scroll[];
  hazards: Hazard[];
  decor: Decor[];
  spawn: { x: number; y: number };
  /** Porte de la paroisse d'arrivée (x du milieu). */
  goalX: number;
  goalGround: number;
}

/** Hasard reproductible (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Le chemin du messager : des paroisses où l'on peut aller à pied ou en
 * voiture, en partant de Muanda (Kongo-Central puis Kinshasa).
 */
export const ROUTE: OfficialParish[] = (() => {
  const local = OFFICIAL_PARISHES.filter((p) => p.country === 'rdc' && p.kind !== 'extension');
  const kc = local.filter((p) => p.region?.fr === 'Kongo Central');
  const kin = local.filter((p) => p.region?.fr === 'Kinshasa');
  const first = ['Section autonome KCC (Muanda)', 'Paroisse de Pika Pende'];
  const head = first.map((n) => kc.find((p) => p.name === n)).filter((p): p is OfficialParish => !!p);
  const rest = kc.filter((p) => !first.includes(p.name));
  const route = [...head, ...rest, ...kin];
  return route.length >= 2 ? route : OFFICIAL_PARISHES.slice(0, 10);
})();

export const groundTop = (rows: number) => WORLD_H - rows * TILE;

/** Construit le trajet numéro `index` (0 = premier). */
export function buildLevel(index: number, messageCount: number, rumorCount: number): Level {
  const r = rng(9173 + index * 7919);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  const diff = Math.min(index, 8);
  const solids: Solid[] = [];
  const tokens: Token[] = [];
  const scrolls: Scroll[] = [];
  const hazards: Hazard[] = [];
  const decor: Decor[] = [];

  let x = 0; // en cases
  let h = 3; // hauteur du sol en cases
  const ground = (from: number, len: number, rows: number) => {
    solids.push({ kind: 'ground', x: from * TILE, y: groundTop(rows), w: len * TILE, h: rows * TILE });
  };
  const tokenRow = (from: number, len: number, rows: number, lift = 1.2) => {
    for (let i = 0; i < len; i++) tokens.push({ x: (from + i + 0.5) * TILE, y: groundTop(rows) - lift * TILE, taken: false });
  };
  const tokenArc = (from: number, len: number, rows: number) => {
    for (let i = 0; i < len; i++) {
      const t = len === 1 ? 0.5 : i / (len - 1);
      tokens.push({ x: (from + 0.5 + i) * TILE, y: groundTop(rows) - (1.2 + Math.sin(t * Math.PI) * 2) * TILE, taken: false });
    }
  };

  // Départ : la paroisse de départ et un sol plat.
  ground(0, 12, h);
  decor.push({ kind: 'house', x: 2 * TILE, ground: h, size: 1 });
  x = 12;

  const total = Math.min(70 + diff * 14, 170);
  const scrollAt = [0.25, 0.5, 0.75].map((f) => f * total);
  let nextScroll = 0;
  let rumorNo = index * 3;

  while (x < total) {
    // Un parchemin sur le prochain sol plat après chaque quart du chemin.
    if (nextScroll < SCROLLS_PER_LEVEL && x >= scrollAt[nextScroll]) {
      const len = 5;
      ground(x, len, h);
      scrolls.push({ x: (x + 2.5) * TILE, y: groundTop(h) - (nextScroll === 1 ? 2.6 : 1.4) * TILE, taken: false });
      x += len;
      nextScroll += 1;
      continue;
    }
    const options: string[] = ['flat', 'flat', 'gap', 'step', 'platforms'];
    if (diff >= 1) options.push('gap', 'stone', 'rumor');
    if (diff >= 2) options.push('moving', 'stone');
    if (diff >= 4) options.push('rumor', 'moving', 'gap');
    // Le premier passage est toujours un sol plat, pour prendre la main.
    const f = x === 12 ? 'flat' : pick(options);

    if (f === 'flat') {
      const len = int(4, 7);
      ground(x, len, h);
      if (r() < 0.7) tokenRow(x + 1, len - 2, h);
      if (r() < 0.5) decor.push({ kind: r() < 0.6 ? 'palm' : 'bush', x: (x + int(0, len - 1)) * TILE, ground: h, size: 0.8 + r() * 0.5 });
      x += len;
    } else if (f === 'gap') {
      const gap = Math.min(MAX_GAP_TILES, 2 + (r() < 0.25 + diff * 0.1 ? 1 : 0));
      tokenArc(x - 0.5, gap + 1, h);
      x += gap;
      h = Math.max(2, Math.min(5, h + pick([-1, 0, 0, 1])));
      const len = int(3, 5);
      ground(x, len, h);
      x += len;
    } else if (f === 'step') {
      const delta = pick([-2, -1, 1, 1, 2]);
      h = Math.max(2, Math.min(6, h + Math.min(MAX_RISE_TILES, delta)));
      const len = int(3, 6);
      ground(x, len, h);
      if (r() < 0.5) tokenRow(x + 1, Math.min(3, len - 1), h);
      x += len;
    } else if (f === 'platforms') {
      // Un trou de 6 cases avec une plateforme au milieu.
      solids.push({ kind: 'platform', x: (x + 2) * TILE, y: groundTop(h + 2), w: 2 * TILE, h: TILE / 2 });
      tokenRow(x + 2, 2, h + 2, 1);
      x += 6;
      const len = int(3, 5);
      ground(x, len, h);
      x += len;
    } else if (f === 'moving') {
      // Un trou de 7 cases traversé par une plateforme qui va et vient.
      const ax = (x + 0.4) * TILE;
      const bx = (x + 4.6) * TILE;
      solids.push({ kind: 'moving', x: ax, y: groundTop(h), w: 2 * TILE, h: TILE / 2, ax, bx, speed: 0.9 + diff * 0.08, dir: 1, dx: 0 });
      tokens.push({ x: (x + 3.5) * TILE, y: groundTop(h) - 1.4 * TILE, taken: false });
      x += 7;
      const len = int(3, 5);
      ground(x, len, h);
      x += len;
    } else if (f === 'stone') {
      // Une pierre qui roule sur un sol plat : on saute par-dessus.
      const len = int(6, 9);
      ground(x, len, h);
      const size = 22;
      hazards.push({ kind: 'stone', x: (x + 1) * TILE, y: groundTop(h) - size, w: size, h: size, a: (x + 1) * TILE, b: (x + len - 1) * TILE - size, speed: 1 + diff * 0.12 + r() * 0.4, dir: -1, word: 0, spin: 0 });
      x += len;
    } else {
      // Un nuage de fausse parole qui monte et descend : passer dessous au bon moment.
      const len = int(6, 8);
      ground(x, len, h);
      const size = 46;
      const top = groundTop(h) - 3.8 * TILE;
      const bottom = groundTop(h) - 0.2 * TILE - 34;
      hazards.push({ kind: 'rumor', x: (x + len / 2) * TILE - size / 2, y: top, w: size, h: 34, a: top, b: bottom, speed: 0.7 + diff * 0.07, dir: 1, word: rumorNo++ % Math.max(1, rumorCount), spin: r() * 6 });
      tokenRow(x + 1, 2, h);
      x += len;
    }
  }

  // Arrivée : la paroisse qui attend le message.
  const endLen = 14;
  ground(x, endLen, h);
  const goalX = (x + 8) * TILE;
  const route = ROUTE;
  return {
    index,
    from: route[index % route.length],
    to: route[(index + 1) % route.length],
    message: (index * 7) % Math.max(1, messageCount),
    length: (x + endLen) * TILE,
    solids,
    tokens,
    scrolls,
    hazards,
    decor,
    spawn: { x: 5 * TILE, y: groundTop(3) - PLAYER_H },
    goalX,
    goalGround: h,
  };
}

export interface Player {
  x: number; y: number; vx: number; vy: number;
  grounded: boolean; facing: 1 | -1;
  coyote: number; buffer: number; jumping: boolean;
  /** Images d'invincibilité après un coup. */
  hurt: number;
  /** Dernier sol sûr, pour revenir après une chute. */
  safe: { x: number; y: number };
  on: Solid | null;
  walk: number;
  /** Après une chute : quelques images sans marcher, pour ne pas retomber aussitôt. */
  stun: number;
}

export interface Input { left: boolean; right: boolean; jump: boolean }

export function newPlayer(level: Level): Player {
  return { x: level.spawn.x, y: level.spawn.y, vx: 0, vy: 0, grounded: true, facing: 1, coyote: 0, buffer: 0, jumping: false, hurt: 0, safe: { ...level.spawn }, on: null, walk: 0, stun: 0 };
}

export const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** Fait bouger les plateformes mobiles, les pierres et les nuages. */
export function stepWorld(level: Level, dt = 1) {
  for (const s of level.solids) {
    if (s.kind !== 'moving' || s.ax === undefined || s.bx === undefined) continue;
    const before = s.x;
    s.x += (s.speed ?? 1) * (s.dir ?? 1) * dt;
    if (s.x >= s.bx) { s.x = s.bx; s.dir = -1; }
    if (s.x <= s.ax) { s.x = s.ax; s.dir = 1; }
    s.dx = s.x - before;
  }
  for (const hz of level.hazards) {
    hz.spin += dt * 0.12 * hz.dir;
    if (hz.kind === 'stone') {
      hz.x += hz.speed * hz.dir * dt;
      if (hz.x <= hz.a) { hz.x = hz.a; hz.dir = 1; }
      if (hz.x >= hz.b) { hz.x = hz.b; hz.dir = -1; }
    } else {
      hz.y += hz.speed * hz.dir * dt;
      if (hz.y <= hz.a) { hz.y = hz.a; hz.dir = 1; }
      if (hz.y >= hz.b) { hz.y = hz.b; hz.dir = -1; }
    }
  }
}

export type StepEvent = 'jump' | 'land' | 'fall';

/** Une image de mouvement du messager. Renvoie ce qui s'est passé. */
export function stepPlayer(p: Player, level: Level, input: Input, jumpPressed: boolean, dt = 1): StepEvent[] {
  const ev: StepEvent[] = [];
  // Porté par la plateforme mobile.
  if (p.grounded && p.on?.kind === 'moving') p.x += p.on.dx ?? 0;

  if (p.stun > 0) p.stun = Math.max(0, p.stun - dt);
  const target = p.stun > 0 ? 0 : (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (target !== 0) {
    p.vx += target * PHYS.accel * dt;
    p.vx = Math.max(-PHYS.run, Math.min(PHYS.run, p.vx));
    p.facing = target > 0 ? 1 : -1;
  } else {
    p.vx *= Math.pow(PHYS.friction, dt);
    if (Math.abs(p.vx) < 0.05) p.vx = 0;
  }

  if (jumpPressed) p.buffer = PHYS.buffer;
  else p.buffer = Math.max(0, p.buffer - dt);
  p.coyote = p.grounded ? PHYS.coyote : Math.max(0, p.coyote - dt);
  if (p.buffer > 0 && p.coyote > 0) {
    p.vy = -PHYS.jump;
    p.grounded = false;
    p.coyote = 0;
    p.buffer = 0;
    p.jumping = true;
    p.on = null;
    ev.push('jump');
  }
  if (p.jumping && !input.jump && p.vy < 0) { p.vy *= PHYS.jumpCut; p.jumping = false; }
  if (p.vy >= 0) p.jumping = false;

  p.vy = Math.min(PHYS.maxFall, p.vy + PHYS.gravity * dt);

  // Horizontal.
  p.x += p.vx * dt;
  p.x = Math.max(0, Math.min(level.length - PLAYER_W, p.x));
  for (const s of level.solids) {
    if (s.kind !== 'ground') continue;
    const box = { x: p.x, y: p.y, w: PLAYER_W, h: PLAYER_H };
    if (!overlap(box, s)) continue;
    if (p.vx > 0 || (p.vx === 0 && p.x + PLAYER_W / 2 < s.x + s.w / 2)) p.x = s.x - PLAYER_W;
    else p.x = s.x + s.w;
    p.vx = 0;
  }

  // Vertical.
  const wasGrounded = p.grounded;
  const prevBottom = p.y + PLAYER_H;
  p.y += p.vy * dt;
  p.grounded = false;
  p.on = null;
  for (const s of level.solids) {
    const box = { x: p.x, y: p.y, w: PLAYER_W, h: PLAYER_H };
    if (!overlap(box, s)) continue;
    if (s.kind === 'ground') {
      if (p.vy >= 0 && prevBottom <= s.y + 8) { p.y = s.y - PLAYER_H; p.vy = 0; p.grounded = true; p.on = s; }
      else if (p.vy < 0) { p.y = s.y + s.h; p.vy = 0; }
    } else if (p.vy >= 0 && prevBottom <= s.y + 6) {
      // Plateformes : on traverse par-dessous, on se pose dessus.
      p.y = s.y - PLAYER_H; p.vy = 0; p.grounded = true; p.on = s;
    }
  }
  if (p.grounded) {
    if (!wasGrounded) ev.push('land');
    if (p.on?.kind === 'ground') {
      // Dernier sol sûr : loin des bords (au moins 2 cases avant le bord droit).
      const sx = Math.max(p.on.x + 6, Math.min(p.on.x + p.on.w - PLAYER_W - 2 * TILE, p.x));
      p.safe = { x: sx, y: p.on.y - PLAYER_H };
    }
  }
  p.walk = p.grounded && Math.abs(p.vx) > 0.3 ? p.walk + Math.abs(p.vx) * dt * 0.09 : p.grounded ? 0 : p.walk;
  if (p.hurt > 0) p.hurt = Math.max(0, p.hurt - dt);

  if (p.y > WORLD_H + 80) {
    ev.push('fall');
    p.x = p.safe.x; p.y = p.safe.y; p.vx = 0; p.vy = 0; p.grounded = true; p.hurt = 90; p.stun = 45;
  }
  return ev;
}

/** Hauteur et longueur du saut complet en courant (pour vérifier les trajets). */
export function jumpReach(): { height: number; distance: number } {
  const air = (2 * PHYS.jump) / PHYS.gravity;
  return { height: (PHYS.jump * PHYS.jump) / (2 * PHYS.gravity), distance: air * PHYS.run };
}

/** Points : 10 par lettre KCC, 50 par parchemin, 40 par vie gardée à l'arrivée. */
export const POINTS = { token: 10, scroll: 50, life: 40, deliver: 100 };

const PROGRESS_KEY = 'kcc-aventure-messager';

export interface Progress { level: number; score: number; best: number; delivered: number }

export function readProgress(): Progress {
  try {
    const v = JSON.parse(localStorage.getItem(PROGRESS_KEY) || 'null') as Partial<Progress> | null;
    if (v && typeof v.level === 'number') return { level: Math.max(0, v.level | 0), score: v.score ?? 0, best: v.best ?? 0, delivered: v.delivered ?? 0 };
  } catch { /* navigation privée */ }
  return { level: 0, score: 0, best: 0, delivered: 0 };
}

export function saveProgress(p: Progress) {
  try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(p)); } catch { /* navigation privée */ }
}
