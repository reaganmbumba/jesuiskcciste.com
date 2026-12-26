import { ALL_QUESTIONS, roundFor, type DuelRound } from '@/content/jeu-duel-paroisses';

/**
 * « Face-à-face en direct » (/jeux/face-a-face) : deux joueurs, chacun sur son
 * téléphone, répondent aux mêmes questions au même moment.
 *
 * Le joueur qui crée la partie (l’hôte) garde l’état de la partie et l’envoie à
 * l’autre après chaque changement ; l’invité n’envoie que ses réponses. Ainsi
 * les deux téléphones voient toujours la même chose. Cette page ne contient que
 * des fonctions pures (testées) ; l’envoi passe par faceRoom.ts.
 */
export const FACE_GAME = 'face-a-face' as const;
export const FACE_QUESTIONS = 10;
export const FACE_SECONDS = 15;
/** Bonne réponse : 10 points + 1 par seconde restante (10 au plus) ; +5 pour le premier qui trouve. */
export const FACE_BASE = 10;
export const FACE_SPEED_MAX = 10;
export const FACE_FIRST_BONUS = 5;
export const FACE_MAX_SCORE = FACE_QUESTIONS * (FACE_BASE + FACE_SPEED_MAX + FACE_FIRST_BONUS);
/** Temps pendant lequel on montre la bonne réponse avant la question suivante. */
export const FACE_REVEAL_MS = 4500;
/** Compte à rebours avant la première question. */
export const FACE_COUNTDOWN_MS = 3000;
/** Un joueur dont on n’a plus de nouvelles depuis ce temps est dit « déconnecté ». */
export const FACE_GONE_MS = 12000;

export interface FacePlayer { id: string; name: string; parish: string }
/** Réponse d’un joueur à une question : choix (null = temps écoulé) et temps mis, en millisecondes. */
export interface FaceAnswer { chosen: number | null; ms: number }
export interface FaceRoundResult { correct: boolean; points: number; first: boolean }

export type FaceStatus = 'lobby' | 'countdown' | 'question' | 'reveal' | 'end';

export interface FaceState {
  code: string;
  /** Monte à chaque changement : un téléphone ignore un état plus ancien que le sien. */
  v: number;
  /** Numéro de la partie dans cette salle (1, puis 2 pour la revanche…). */
  match: number;
  status: FaceStatus;
  host: FacePlayer;
  guest: FacePlayer | null;
  rounds: { id: number; order: number[] }[];
  index: number;
  /** answers[playerId][index] */
  answers: Record<string, (FaceAnswer | null)[]>;
  /** Heure (horloge de l’hôte) du début de l’étape en cours, pour les comptes à rebours. */
  since: number;
}

/** Code de 4 chiffres, facile à dire au téléphone ou à écrire dans WhatsApp. */
export function newCode(rand: () => number = Math.random): string {
  return String(Math.floor(rand() * 9000) + 1000);
}

export const cleanCode = (s: string) => s.replace(/\D/g, '').slice(0, 4);
export const validCode = (s: string) => /^[1-9]\d{3}$/.test(s);

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 10 questions au hasard parmi les 100 du site, réponses mélangées. */
export function drawFaceRounds(rand: () => number = Math.random): { id: number; order: number[] }[] {
  return shuffle(ALL_QUESTIONS.map((_, i) => i), rand)
    .slice(0, FACE_QUESTIONS)
    .map((id) => ({ id, order: shuffle(ALL_QUESTIONS[id].options.map((_, i) => i), rand) }));
}

/** La question à afficher (ou null si l’état reçu ne correspond pas aux questions du site). */
export function roundAt(state: FaceState, index = state.index): DuelRound | null {
  const r = state.rounds[index];
  const q = r && ALL_QUESTIONS[r.id];
  if (!q || !Array.isArray(r.order) || r.order.length !== q.options.length) return null;
  return roundFor(r.id, r.order);
}

export function newRoom(code: string, host: FacePlayer, now: number): FaceState {
  return { code, v: 1, match: 0, status: 'lobby', host, guest: null, rounds: [], index: 0, answers: {}, since: now };
}

const bump = (s: FaceState, patch: Partial<FaceState>): FaceState => ({ ...s, ...patch, v: s.v + 1 });

/**
 * Quelqu’un frappe à la porte. Accepté si la place est libre ou si c’est
 * l’invité déjà inscrit (il revient après une coupure). Renvoie l’état
 * inchangé (même objet) si rien ne change.
 */
export function joinRoom(s: FaceState, p: FacePlayer): FaceState {
  if (p.id === s.host.id) return s;
  if (s.guest && s.guest.id !== p.id) return s;
  if (s.guest && s.guest.name === p.name && s.guest.parish === p.parish) return s;
  return bump(s, { guest: p });
}

/** Le premier quitte la salle avant le début : la place se libère. */
export function leaveRoom(s: FaceState, id: string): FaceState {
  if (s.guest?.id !== id || s.status !== 'lobby') return s;
  return bump(s, { guest: null });
}

/** Nouvelle partie (la première, ou la revanche) : compte à rebours puis question 1. */
export function startMatch(s: FaceState, now: number, rand: () => number = Math.random): FaceState {
  if (!s.guest) return s;
  return bump(s, { match: s.match + 1, status: 'countdown', rounds: drawFaceRounds(rand), index: 0, answers: { [s.host.id]: [], [s.guest.id]: [] }, since: now });
}

export function showQuestion(s: FaceState, now: number): FaceState {
  if (s.status !== 'countdown') return s;
  return bump(s, { status: 'question', index: 0, since: now });
}

const players = (s: FaceState) => (s.guest ? [s.host.id, s.guest.id] : [s.host.id]);

/** Enregistre une réponse (une seule par joueur et par question). */
export function answer(s: FaceState, id: string, match: number, index: number, a: FaceAnswer): FaceState {
  if (s.status !== 'question' || match !== s.match || index !== s.index || !players(s).includes(id)) return s;
  const mine = s.answers[id] ?? [];
  if (mine[index]) return s;
  const round = roundAt(s, index);
  const chosen = round && a.chosen !== null && a.chosen >= 0 && a.chosen < round.options.length ? Math.floor(a.chosen) : null;
  const ms = Math.max(0, Math.min(FACE_SECONDS * 1000, Math.round(Number(a.ms) || 0)));
  const next = [...mine];
  next[index] = { chosen, ms: chosen === null ? FACE_SECONDS * 1000 : ms };
  return bump(s, { answers: { ...s.answers, [id]: next } });
}

export const everyoneAnswered = (s: FaceState) => players(s).every((id) => !!s.answers[id]?.[s.index]);

/** Montre la bonne réponse (tout le monde a répondu ou le temps est écoulé). */
export function reveal(s: FaceState, now: number): FaceState {
  if (s.status !== 'question') return s;
  const answers = { ...s.answers };
  for (const id of players(s)) {
    const list = [...(answers[id] ?? [])];
    if (!list[s.index]) list[s.index] = { chosen: null, ms: FACE_SECONDS * 1000 };
    answers[id] = list;
  }
  return bump(s, { status: 'reveal', answers, since: now });
}

export function nextQuestion(s: FaceState, now: number): FaceState {
  if (s.status !== 'reveal') return s;
  if (s.index + 1 >= s.rounds.length) return bump(s, { status: 'end', since: now });
  return bump(s, { status: 'question', index: s.index + 1, since: now });
}

/** Points de chacun à une question : 10 + vitesse, +5 au plus rapide des bonnes réponses. */
export function roundResults(s: FaceState, index: number): Record<string, FaceRoundResult> {
  const round = roundAt(s, index);
  const out: Record<string, FaceRoundResult> = {};
  const ids = players(s);
  const right = ids.filter((id) => round && s.answers[id]?.[index]?.chosen === round.correct);
  const fastest = right.length ? Math.min(...right.map((id) => s.answers[id]![index]!.ms)) : -1;
  // Égalité parfaite au centième : les deux ont le bonus.
  for (const id of ids) {
    const a = s.answers[id]?.[index];
    const correct = right.includes(id);
    const first = correct && a!.ms === fastest;
    const secondsLeft = a ? (FACE_SECONDS * 1000 - a.ms) / 1000 : 0;
    const points = correct ? FACE_BASE + Math.max(0, Math.min(FACE_SPEED_MAX, Math.floor(secondsLeft))) + (first ? FACE_FIRST_BONUS : 0) : 0;
    out[id] = { correct, points, first };
  }
  return out;
}

/** Totaux : seulement les questions déjà dévoilées comptent. */
export function totals(s: FaceState): Record<string, { points: number; right: number }> {
  const done = s.status === 'reveal' || s.status === 'end' ? s.index + 1 : s.index;
  const out: Record<string, { points: number; right: number }> = {};
  for (const id of players(s)) out[id] = { points: 0, right: 0 };
  for (let i = 0; i < Math.min(done, s.rounds.length); i++) {
    const r = roundResults(s, i);
    for (const id of Object.keys(r)) { out[id].points += r[id].points; if (r[id].correct) out[id].right += 1; }
  }
  return out;
}

/** Gagnant de la partie : id du joueur, ou null pour une égalité. */
export function winner(s: FaceState): string | null {
  if (!s.guest) return null;
  const t = totals(s);
  const h = t[s.host.id];
  const g = t[s.guest.id];
  if (h.points !== g.points) return h.points > g.points ? s.host.id : s.guest.id;
  if (h.right !== g.right) return h.right > g.right ? s.host.id : s.guest.id;
  return null;
}

/** Un état reçu d’un autre téléphone a-t-il la bonne forme ? (On ne fait pas confiance aux messages.) */
export function isFaceState(x: unknown): x is FaceState {
  const s = x as FaceState;
  return !!s && typeof s === 'object' && typeof s.code === 'string' && typeof s.v === 'number' && typeof s.match === 'number'
    && ['lobby', 'countdown', 'question', 'reveal', 'end'].includes(s.status)
    && !!s.host && typeof s.host.id === 'string' && Array.isArray(s.rounds) && typeof s.index === 'number' && !!s.answers && typeof s.answers === 'object';
}

/** Victoires, défaites et égalités gardées dans le téléphone. */
export interface FaceRecord { wins: number; losses: number; draws: number }
const RECORD_KEY = 'kcc-face-a-face-bilan';

export function readRecord(): FaceRecord {
  try {
    const v = JSON.parse(localStorage.getItem(RECORD_KEY) ?? 'null') as FaceRecord | null;
    return { wins: Number(v?.wins) || 0, losses: Number(v?.losses) || 0, draws: Number(v?.draws) || 0 };
  } catch { return { wins: 0, losses: 0, draws: 0 }; }
}

/** Compte une partie une seule fois (salle + numéro de partie). */
export function saveResult(roomId: string, match: number, result: 'win' | 'loss' | 'draw'): FaceRecord {
  const rec = readRecord();
  try {
    const seenKey = 'kcc-face-a-face-vu';
    const seen = JSON.parse(localStorage.getItem(seenKey) ?? '[]') as string[];
    const k = `${roomId}:${match}`;
    if (seen.includes(k)) return rec;
    if (result === 'win') rec.wins += 1; else if (result === 'loss') rec.losses += 1; else rec.draws += 1;
    localStorage.setItem(RECORD_KEY, JSON.stringify(rec));
    localStorage.setItem(seenKey, JSON.stringify([...seen, k].slice(-30)));
  } catch { /* navigation privée */ }
  return rec;
}
