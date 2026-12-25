import { isDemoMode } from '@/config/env';
import { supabase } from '@/lib/supabase';
import { camelize } from '@/utils/case';
import { OFFICIAL_PARISHES, PARISH_COUNTRIES, type OfficialParish } from '@/content/paroisses';
import { officialParishValue } from '@/components/common/OfficialParishList';
import { bestPerPlayer, demoScoresFor, type LeaderboardRow, type Player } from './scores';

/**
 * Le duel des paroisses (/jeux/duel-paroisses).
 *
 * Le joueur choisit sa paroisse dans la liste officielle (pas de texte libre),
 * pour qu'une même paroisse ne soit pas coupée en plusieurs lignes.
 * Total d'une paroisse = somme du MEILLEUR score de chacun de ses joueurs :
 * rejouer sans fin n'ajoute rien, seul un meilleur score fait monter la paroisse.
 */
export const DUEL_GAME = 'duel-paroisses' as const;

export interface DuelParish { n: number; value: string; name: string; place: string; parish: OfficialParish }

/** Les paroisses de la liste officielle, avec la valeur enregistrée : « Paroisse de Matete (Kinshasa) ». */
/** Seulement les paroisses et les sections autonomes (pas les extensions ni les autres entrées). */
export const DUEL_PARISHES: DuelParish[] = OFFICIAL_PARISHES.filter((p) => p.kind === 'paroisse' || p.kind === 'section').map((p) => ({
  n: p.n,
  value: officialParishValue(p),
  name: p.name,
  place: p.region?.fr ?? PARISH_COUNTRIES[p.country].fr,
  parish: p,
}));

const VALUES = new Set(DUEL_PARISHES.map((p) => p.value));
export const isOfficialParishValue = (v: string) => VALUES.has(v.trim());

const STOP = new Set(['paroisse', 'paroisses', 'parish', 'paroquia', 'de', 'du', 'des', 'la', 'le', 'les', 'l', 'd', 'section', 'autonome', 'extension', 'p', 'kcc', 'ebnm']);

/** Mots utiles d'un nom de paroisse : sans accents, sans « paroisse de », en minuscules. */
export function parishWords(s: string): string[] {
  return s
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’'`]/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter((w) => w && !STOP.has(w));
}

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Recherche dans la liste officielle (nom ou lieu). */
export function searchParishes(query: string): DuelParish[] {
  const q = plain(query).trim();
  if (!q) return DUEL_PARISHES;
  const words = q.replace(/[’'`]/g, ' ').split(/[^a-z0-9]+/).filter(Boolean);
  return DUEL_PARISHES.filter((p) => {
    const hay = plain(`${p.name} ${p.place} ${p.n}`);
    return words.every((w) => hay.includes(w));
  });
}

/**
 * Paroisse officielle qui correspond à ce que le joueur avait écrit dans un
 * autre jeu (« PIKA PENDE », « Paroisse de pika »…), ou null si on ne sait pas.
 */
export function guessParish(text: string | null | undefined): DuelParish | null {
  if (!text) return null;
  if (isOfficialParishValue(text)) return DUEL_PARISHES.find((p) => p.value === text.trim()) ?? null;
  const typed = parishWords(text);
  if (typed.length === 0) return null;
  const matches = DUEL_PARISHES.filter((p) => {
    const words = parishWords(p.name);
    if (words.length === 0) return false;
    // Tous les mots tapés se trouvent au début d'un mot officiel (ou l'inverse).
    return typed.every((t) => words.some((w) => w.startsWith(t) || (t.length >= 4 && t.startsWith(w))));
  });
  return matches.length === 1 ? matches[0] : null;
}

/** Une ligne du classement des paroisses. */
export interface ParishRankRow { parish: string; total: number; players: number; best: number }

/** Classement des paroisses : somme du meilleur score de chaque joueur. */
export function computeParishRanking(rows: LeaderboardRow[], limit = 10): ParishRankRow[] {
  const best = bestPerPlayer(rows, Number.MAX_SAFE_INTEGER);
  const byParish = new Map<string, ParishRankRow>();
  for (const r of best) {
    const cur = byParish.get(r.parish) ?? { parish: r.parish, total: 0, players: 0, best: 0 };
    cur.total += r.score;
    cur.players += 1;
    cur.best = Math.max(cur.best, r.score);
    byParish.set(r.parish, cur);
  }
  return [...byParish.values()].sort((a, b) => b.total - a.total || b.players - a.players || a.parish.localeCompare(b.parish)).slice(0, limit);
}

export async function parishRanking(limit = 10): Promise<ParishRankRow[]> {
  if (isDemoMode || !supabase) return computeParishRanking(demoScoresFor(DUEL_GAME), limit);
  const { data, error } = await supabase.rpc('parish_duel_ranking', { p_limit: limit });
  if (error) throw error;
  return camelize<ParishRankRow[]>(data ?? []).map((r) => ({ ...r, total: Number(r.total), players: Number(r.players), best: Number(r.best) }));
}

/** Meilleur score de ce joueur au duel, gardé dans le téléphone (pour dire combien il a apporté à sa paroisse). */
const bestKey = 'kcc-duel-paroisses-records';
const playerKey = (p: Player) => `${p.name.toLowerCase()}|${p.parish.toLowerCase()}`;

export function readDuelBest(p: Player | null): number {
  if (!p) return 0;
  try { return Number((JSON.parse(localStorage.getItem(bestKey) ?? '{}') as Record<string, number>)[playerKey(p)]) || 0; } catch { return 0; }
}

export function saveDuelBest(p: Player, score: number) {
  try {
    const all = JSON.parse(localStorage.getItem(bestKey) ?? '{}') as Record<string, number>;
    if (score > (all[playerKey(p)] ?? 0)) all[playerKey(p)] = score;
    localStorage.setItem(bestKey, JSON.stringify(all));
  } catch { /* navigation privée */ }
}
