import { supabase } from '@/lib/supabase';
import { PUBLIC_SITE_URL } from '@/config/site';
import { audioKind } from '@/features/coffrets/coffrets';
import { dialCodeForParish } from '@/lib/whatsappNumber';

/**
 * Concours « La Belle Voix KCC » : groupes de 4 chanteurs comme au football.
 * Dans un groupe, chacun affronte les 3 autres en duel (1 contre 1) : 6 duels.
 * Un duel = une ligne voice_groups avec 2 voix ; « pool » = le nom du groupe.
 * Gagner un duel = 3 points, égalité = 1 point. Les 2 premiers passent.
 * Le nom et la paroisse des chanteurs sont publics, comme ceux des votants.
 * Chaque chanteur enregistre sa voix sur le site avec son lien personnel
 * (/concours/<duel>/chanter/<jeton>), 2 minutes au plus. Les voix sont dans
 * un stockage privé : personne ne peut les écouter avant que les 2 soient là.
 * Le vote s'ouvre alors tout seul pour vote_hours heures.
 */

const BUCKET = 'concours-artistes';
/** Stockage privé des voix enregistrées sur le site. */
const PRIVATE_BUCKET = 'belle-voix';
/** Délai pour enregistrer sa voix après la création du duel, en heures. Après : forfait. */
export const RECORD_HOURS = 24;
/** Prix pour 32 chanteurs (2 $ × 2 chanteurs × 64 duels = 256 $, partagés 50 / 30 / 20 %). */
export const PRIZES = { singers: 32, total: 256, places: [128, 77, 51], shares: [50, 30, 20] };

/**
 * Prix selon le nombre d'inscrits, comme le fait le site : groupes de 4 (un reste de 1 ou 2
 * chanteurs va dans les autres groupes), chacun contre chacun, puis tableau de 2 à 32 places
 * (64 à partir de 32 groupes) et match pour la 3e place. 2 $ par chanteur et par duel, tout partagé 50 / 30 / 20 %.
 */
export function prizesFor(n: number): { singers: number; duels: number; total: number; places: number[] } {
  if (n < 2) return { singers: n, duels: 0, total: 0, places: [0, 0, 0] };
  const full = Math.floor(n / 4);
  const r = n % 4;
  const sizes = Array(full).fill(4) as number[];
  if (full === 0) sizes.push(r);
  else if (r >= 3) sizes.push(r);
  else for (let i = 0; i < r; i++) sizes[i % sizes.length] += 1;
  const groupDuels = sizes.reduce((t, x) => t + (x * (x - 1)) / 2, 0);
  let q = 2;
  while (q * 2 <= Math.min(2 * sizes.length, 64)) q *= 2;
  const duels = groupDuels + (q - 1) + (q >= 4 ? 1 : 0);
  const total = duels * 2 * MATCH_FEE_USD;
  const places = PRIZES.shares.map((x) => Math.round((total * x) / 100));
  return { singers: n, duels, total, places };
}
const MATCH_FEE_USD = 2;
/** Durée maximale d'un enregistrement, en secondes. */
export const MAX_RECORD_SECONDS = 120;
/** Date d'ouverture d'un duel qui attend encore des voix. */
const WAITING_OPENS = '2100-01-01T00:00:00Z';
const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';
export const EXAMPLE_GROUP_ID = 'exemple';
/** Nombre de chanteurs qualifiés par groupe. */
export const QUALIFIED_PER_GROUP = 2;
/** Points d'un duel. */
export const POINTS = { win: 3, draw: 1, loss: 0 };

/** Calendrier (proposé, facile à changer). */
export const PHASES = [
  { when: { fr: 'Jusqu’au 6 janvier', en: 'Until 6 January', pt: 'Até 6 de janeiro' }, what: { fr: 'Inscriptions (gratuites)', en: 'Sign-ups (free)', pt: 'Inscrições (grátis)' } },
  { when: { fr: '9 janvier', en: '9 January', pt: '9 de janeiro' }, what: { fr: 'Les groupes de 4 sont complets', en: 'The groups of 4 are complete', pt: 'Os grupos de 4 ficam completos' } },
  { when: { fr: '11 au 22 janvier', en: '11 to 22 January', pt: '11 a 22 de janeiro' }, what: { fr: 'Phase de groupes : 6 duels par groupe, 2 qualifiés', en: 'Group stage: 6 duels per group, 2 qualify', pt: 'Fase de grupos: 6 duelos por grupo, 2 qualificados' } },
  { when: { fr: '23 et 24 janvier', en: '23 and 24 January', pt: '23 e 24 de janeiro' }, what: { fr: 'Huitièmes de finale', en: 'Round of 16', pt: 'Oitavos de final' } },
  { when: { fr: '25 et 26 janvier', en: '25 and 26 January', pt: '25 e 26 de janeiro' }, what: { fr: 'Quarts de finale', en: 'Quarter-finals', pt: 'Quartos de final' } },
  { when: { fr: '27 janvier', en: '27 January', pt: '27 de janeiro' }, what: { fr: 'Demi-finales', en: 'Semi-finals', pt: 'Meias-finais' } },
  { when: { fr: '28 janvier', en: '28 January', pt: '28 de janeiro' }, what: { fr: 'Match pour la 3e place', en: 'Third-place match', pt: 'Jogo do 3.º lugar' } },
  { when: { fr: '29 au 31 janvier', en: '29 to 31 January', pt: '29 a 31 de janeiro' }, what: { fr: 'La grande finale', en: 'The grand final', pt: 'A grande final' } },
];

function randomCode(n: number): string {
  const bytes = new Uint8Array(n);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

const db = () => {
  if (!supabase) throw new Error('Le site n’est pas relié à la base de données.');
  return supabase;
};

const publicUrl = (path: string) => (path.startsWith('/') ? path : db().storage.from(BUCKET).getPublicUrl(path).data.publicUrl);
const PRIVATE_PREFIX = `${PRIVATE_BUCKET}/`;
/** Adresse d'écoute : lien signé pour le stockage privé (refusé tant que les 2 voix ne sont pas là). */
async function audioUrl(path: string): Promise<string> {
  if (!path.startsWith(PRIVATE_PREFIX)) return publicUrl(path);
  const { data, error } = await db().storage.from(PRIVATE_BUCKET).createSignedUrl(path.slice(PRIVATE_PREFIX.length), 6 * 3600);
  if (error || !data) return '';
  return data.signedUrl;
}

export interface Voice { slot: number; audioUrl: string; recorded: boolean; singerName: string | null; parish: string | null; song: string | null }
export interface VoiceVote { slot: number; voterName: string; voterParish: string; createdAt: string }
export interface VoiceGroup {
  id: string;
  label: string;
  /** Groupe (« Groupe A »), vide pour un duel hors groupe. */
  pool: string;
  opensAt: string;
  closesAt: string;
  revealed: boolean;
  /** Une voix au moins n'est pas encore enregistrée : ni écoute ni vote. */
  waiting: boolean;
  /** Fin du délai pour enregistrer les voix. */
  recordUntil?: string;
  voices: Voice[];
  votes: VoiceVote[];
  example?: boolean;
}
export interface DuelEntry { slot: number; singerName: string; parish: string; votes: number; recorded?: boolean }
export interface VoiceGroupSummary { id: string; label: string; pool: string; opensAt: string; closesAt: string; recordUntil?: string; entries: DuelEntry[] }

/**
 * Forfait : le délai pour enregistrer est passé et une voix au moins manque.
 * Ceux qui ont enregistré gagnent (3 points) ; ceux qui n'ont pas enregistré perdent.
 */
export function forfeit(g: { recordUntil?: string; entries: { slot: number; recorded?: boolean }[] }, now = Date.now()): { winners: number[]; losers: number[] } | null {
  if (!g.recordUntil || now < new Date(g.recordUntil).getTime()) return null;
  const losers = g.entries.filter((e) => e.recorded === false).map((e) => e.slot);
  if (!losers.length) return null;
  return { winners: g.entries.filter((e) => e.recorded).map((e) => e.slot), losers };
}
/** Un duel qui attend encore l'enregistrement d'une voix. */
export const isWaiting = (g: { opensAt: string }) => new Date(g.opensAt).getTime() >= new Date(WAITING_OPENS).getTime();

export const groupUrl = (id: string, lang = 'fr') => `${PUBLIC_SITE_URL}/concours/${id}?lang=${lang}`;

/* ------------------------------------------------------------------ */
/* Groupe d'exemple : rien n'est enregistré, les votes restent sur le téléphone. */

const EXAMPLE_VOTES_KEY = 'kcc.voix.exemple.votes';
const EXAMPLE_REVEAL_KEY = 'kcc.voix.exemple.revele';
const EXAMPLE_SINGERS = [
  { singerName: 'Chanteur exemple A', parish: 'Paroisse de Kalamu (Kinshasa)', song: 'Chant d’exemple 1' },
  { singerName: 'Chanteuse exemple B', parish: 'Paroisse de Inkisi (Kongo Central)', song: 'Chant d’exemple 2' },
  { singerName: 'Chanteur exemple C', parish: 'Paroisse de Palanca (Angola)', song: 'Chant d’exemple 3' },
  { singerName: 'Chanteuse exemple D', parish: 'Paroisse de Pika Pende (Kongo Central)', song: 'Chant d’exemple 4' },
];
const exampleBaseVotes: VoiceVote[] = [
  { slot: 2, voterName: 'Votant exemple 1', voterParish: 'Paroisse de Matete (Kinshasa)', createdAt: '2027-01-11T19:05:00Z' },
  { slot: 1, voterName: 'Votant exemple 2', voterParish: 'Paroisse de Kimpese (Kongo Central)', createdAt: '2027-01-11T19:12:00Z' },
  { slot: 2, voterName: 'Votant exemple 3', voterParish: 'Paroisse de Lemba (Kinshasa)', createdAt: '2027-01-11T19:20:00Z' },
];
const EXAMPLE_POOL = 'Groupe A (exemple)';
const EXAMPLE_SINGER_KEY = 'kcc.voix.exemple.chanteur';

/** Groupe d'exemple pour le classement : 6 duels inventés. */
export function examplePool(): VoiceGroupSummary[] {
  const [a, b, c, d] = EXAMPLE_SINGERS;
  const duel = (n: number, x: typeof a, vx: number, y: typeof a, vy: number): VoiceGroupSummary => ({
    id: `ex${n}`, label: `${EXAMPLE_POOL} · Duel ${n}`, pool: EXAMPLE_POOL, opensAt: new Date(Date.now() - 48 * 3600_000).toISOString(), closesAt: new Date(Date.now() - 24 * 3600_000).toISOString(),
    entries: [{ slot: 1, singerName: x.singerName, parish: x.parish, votes: vx }, { slot: 2, singerName: y.singerName, parish: y.parish, votes: vy }],
  });
  return [duel(1, a, 41, b, 58), duel(2, c, 33, d, 33), duel(3, a, 50, c, 27), duel(4, b, 39, d, 44), duel(5, a, 46, d, 31), duel(6, b, 52, c, 30)];
}
function readLocal<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
}

export function exampleGroup(): VoiceGroup {
  const now = Date.now();
  const revealed = readLocal(EXAMPLE_REVEAL_KEY, false);
  return {
    id: EXAMPLE_GROUP_ID,
    label: 'Groupe A · Duel 1',
    pool: EXAMPLE_POOL,
    opensAt: new Date(now - 4 * 3600_000).toISOString(),
    closesAt: new Date(revealed ? now - 1000 : now + 20 * 3600_000).toISOString(),
    revealed,
    waiting: false,
    recordUntil: new Date(now + 20 * 3600_000).toISOString(),
    voices: EXAMPLE_SINGERS.slice(0, 2).map((s, i) => ({ slot: i + 1, audioUrl: `/audio/concours/exemple-voix-${i + 1}.mp3`, recorded: true, ...s })),
    votes: [...exampleBaseVotes, ...readLocal<VoiceVote[]>(EXAMPLE_VOTES_KEY, [])],
    example: true,
  };
}
/** Exemple : montrer le résultat sans attendre la fin du vote. */
export function revealExample() { try { localStorage.setItem(EXAMPLE_REVEAL_KEY, 'true'); } catch { /* rien */ } }

/* ------------------------------------------------------------------ */

interface PublicRow {
  id: string; label: string; pool?: string; opens_at: string; closes_at: string; revealed: boolean; record_until?: string;
  voices: { slot: number; audio_path: string | null; recorded?: boolean; singer_name: string | null; parish: string | null; song: string | null }[];
  votes: { slot: number; voter_name: string; voter_parish: string; created_at: string }[];
}

export async function getGroup(id: string): Promise<VoiceGroup | null> {
  if (id === EXAMPLE_GROUP_ID) return exampleGroup();
  if (!/^[a-z0-9]{8}$/.test(id)) return null;
  const { data, error } = await db().rpc('voice_group_public', { p_id: id });
  if (error) throw error;
  if (!data) return null;
  const r = data as PublicRow;
  const voices = await Promise.all(r.voices.map(async (v) => ({
    slot: v.slot, audioUrl: v.audio_path ? await audioUrl(v.audio_path) : '', recorded: v.recorded ?? !!v.audio_path,
    singerName: v.singer_name, parish: v.parish, song: v.song,
  })));
  return {
    id: r.id, label: r.label, pool: r.pool ?? '', opensAt: r.opens_at, closesAt: r.closes_at, revealed: !!r.revealed,
    waiting: voices.some((v) => !v.recorded),
    recordUntil: r.record_until,
    voices,
    votes: r.votes.map((v) => ({ slot: v.slot, voterName: v.voter_name, voterParish: v.voter_parish, createdAt: v.created_at })),
  };
}

export async function listGroupsPublic(): Promise<VoiceGroupSummary[]> {
  const { data, error } = await db().rpc('voice_groups_list');
  if (error) throw error;
  type R = { id: string; label: string; pool?: string; opens_at: string; closes_at: string; record_until?: string; voices?: number; entries?: { slot: number; singer_name: string; parish: string; votes: number; recorded?: boolean }[] };
  // Avant le SQL des duels, la fonction ne renvoyait qu'un tableau sans les chanteurs.
  return ((Array.isArray(data) ? data : []) as R[]).map((g) => ({
    id: g.id, label: g.label, pool: g.pool ?? '', opensAt: g.opens_at, closesAt: g.closes_at, recordUntil: g.record_until,
    entries: (g.entries ?? []).sort((a, b) => a.slot - b.slot).map((e) => ({ slot: e.slot, singerName: e.singer_name, parish: e.parish, votes: e.votes, recorded: e.recorded })),
  }));
}

export interface StandingRow { key: string; singerName: string; parish: string; played: number; won: number; drawn: number; lost: number; votesFor: number; votesAgainst: number; points: number }

/** Classement d'un groupe comme au football, à partir de ses duels terminés. */
export function standings(duels: VoiceGroupSummary[], now = Date.now()): StandingRow[] {
  const rows = new Map<string, StandingRow>();
  const row = (e: DuelEntry) => {
    const key = `${e.singerName.trim().toLowerCase()}|${e.parish}`;
    let r = rows.get(key);
    if (!r) { r = { key, singerName: e.singerName, parish: e.parish, played: 0, won: 0, drawn: 0, lost: 0, votesFor: 0, votesAgainst: 0, points: 0 }; rows.set(key, r); }
    return r;
  };
  for (const d of duels) {
    for (const e of d.entries) row(e);
    const ff = forfeit(d, now);
    if (ff && d.entries.length === 2) {
      for (const e of d.entries) {
        const r = row(e);
        r.played++;
        if (ff.winners.includes(e.slot)) { r.won++; r.points += POINTS.win; } else r.lost++;
      }
      continue;
    }
    if (d.entries.length !== 2 || now < new Date(d.closesAt).getTime()) continue;
    const [x, y] = d.entries;
    const rx = row(x), ry = row(y);
    rx.played++; ry.played++;
    rx.votesFor += x.votes; rx.votesAgainst += y.votes; ry.votesFor += y.votes; ry.votesAgainst += x.votes;
    if (x.votes > y.votes) { rx.won++; ry.lost++; rx.points += POINTS.win; }
    else if (y.votes > x.votes) { ry.won++; rx.lost++; ry.points += POINTS.win; }
    else { rx.drawn++; ry.drawn++; rx.points += POINTS.draw; ry.points += POINTS.draw; }
  }
  return [...rows.values()].sort((a, b) => b.points - a.points || (b.votesFor - b.votesAgainst) - (a.votesFor - a.votesAgainst) || b.votesFor - a.votesFor || a.singerName.localeCompare(b.singerName));
}

const VOTER_KEY = 'kcc.concours.voter';
const votedKey = (id: string) => `kcc.voix.vote.${id}`;
const listenedKey = (id: string) => `kcc.voix.ecoute.${id}`;

function voterKey(): string {
  try {
    let k = localStorage.getItem(VOTER_KEY);
    if (!k) { k = crypto.randomUUID(); localStorage.setItem(VOTER_KEY, k); }
    return k;
  } catch {
    return crypto.randomUUID();
  }
}

/** Voix déjà choisie depuis ce téléphone, ou null. */
export function myVote(id: string): number | null {
  try { const v = Number(localStorage.getItem(votedKey(id))); return v >= 1 && v <= 4 ? v : null; } catch { return null; }
}
export function hasListened(id: string): boolean {
  try { return localStorage.getItem(listenedKey(id)) === '1'; } catch { return false; }
}
export function markListened(id: string) {
  try { localStorage.setItem(listenedKey(id), '1'); } catch { /* rien */ }
}

export type VoteResult = 'ok' | 'already' | 'closed' | 'not_open' | 'parish' | 'invalid' | 'missing';

export async function castVote(g: VoiceGroup, slot: number, name: string, parish: string): Promise<VoteResult> {
  if (myVote(g.id)) return 'already';
  const clean = name.trim().replace(/\s+/g, ' ');
  if (g.example) {
    const votes = readLocal<VoiceVote[]>(EXAMPLE_VOTES_KEY, []);
    if (votes.some((v) => v.voterName.toLowerCase() === clean.toLowerCase() && v.voterParish === parish)) return 'already';
    try { localStorage.setItem(EXAMPLE_VOTES_KEY, JSON.stringify([...votes, { slot, voterName: clean, voterParish: parish, createdAt: new Date().toISOString() }])); } catch { /* rien */ }
  } else {
    const { data, error } = await db().rpc('vote_voice', { p_group: g.id, p_slot: slot, p_name: clean, p_parish: parish, p_key: voterKey() });
    if (error) throw error;
    const r = String(data) as VoteResult;
    if (r !== 'ok') return r;
  }
  try { localStorage.setItem(votedKey(g.id), String(slot)); } catch { /* rien */ }
  return 'ok';
}

export function resetExample() {
  try {
    for (const k of [EXAMPLE_VOTES_KEY, EXAMPLE_REVEAL_KEY, EXAMPLE_SINGER_KEY, votedKey(EXAMPLE_GROUP_ID), listenedKey(EXAMPLE_GROUP_ID)]) localStorage.removeItem(k);
  } catch { /* rien */ }
}

/** Classement d'un groupe : voix triées par nombre de votes (à égalité, le numéro). */
export function ranking(g: VoiceGroup): { slot: number; votes: number }[] {
  return g.voices.map((v) => ({ slot: v.slot, votes: g.votes.filter((x) => x.slot === v.slot).length }))
    .sort((a, b) => b.votes - a.votes || a.slot - b.slot);
}

/* ------------------------------------------------------------------ */
/* Administration */

export interface NewVoice { singerName: string; parish: string; song: string; audio: (Blob & { name?: string }) | null }
export interface NewGroup { label: string; pool: string; voices: NewVoice[]; opensAt: Date; hours: number }

/**
 * Crée un duel. Chaque chanteur reçoit un lien personnel pour enregistrer sa voix.
 * Si l'administration donne déjà tous les vocaux, le vote s'ouvre à la date choisie ;
 * sinon il s'ouvre tout seul quand la dernière voix est enregistrée.
 */
export async function createGroup(g: NewGroup): Promise<string> {
  const id = randomCode(8);
  const uploaded: string[] = [];
  const all = g.voices.every((v) => v.audio);
  try {
    const opens = all ? g.opensAt : new Date(WAITING_OPENS);
    const { error: e1 } = await db().from('voice_groups').insert({ id, label: g.label.trim(), pool: g.pool.trim(), vote_hours: g.hours, opens_at: opens.toISOString(), closes_at: new Date(opens.getTime() + g.hours * 3600_000).toISOString() });
    if (e1) throw e1;
    const rows = [];
    for (const [i, v] of g.voices.entries()) {
      const token = randomCode(16);
      let audioPath: string | null = null;
      if (v.audio) {
        const kind = audioKind(v.audio);
        if (!kind) throw new Error(`Format du vocal de ${v.singerName} non pris en charge (mp3, m4a, ogg, opus, webm, wav, aac, amr).`);
        if (v.audio.size > 8 * 1024 * 1024) throw new Error('Vocal trop lourd (8 Mo au plus).');
        const path = `${id}/${token}-${randomCode(6)}.${kind.ext}`;
        const { error } = await db().storage.from(PRIVATE_BUCKET).upload(path, v.audio, { contentType: kind.type, upsert: false });
        if (error) throw new Error(`Envoi du vocal impossible : ${error.message}`);
        uploaded.push(path);
        audioPath = PRIVATE_PREFIX + path;
      }
      rows.push({ group_id: id, slot: i + 1, singer_name: v.singerName.trim(), parish: v.parish, song: v.song.trim(), audio_path: audioPath, record_token: token });
    }
    const { error: e2 } = await db().from('voice_entries').insert(rows);
    if (e2) throw e2;
    return id;
  } catch (e) {
    if (uploaded.length) await db().storage.from(PRIVATE_BUCKET).remove(uploaded).catch(() => undefined);
    await db().from('voice_groups').delete().eq('id', id);
    throw e;
  }
}

/** Lien personnel d'un chanteur pour enregistrer sa voix. */
export const singerUrl = (id: string, token: string, lang = 'fr') => `${PUBLIC_SITE_URL}/concours/${id}/chanter/${token}?lang=${lang}`;

/** Message WhatsApp à envoyer en privé à un chanteur. */
export function singerMessage(g: { id: string; label: string }, e: { singerName: string; parish: string; recordToken: string | null }, others: string[], abroadPayment = ''): string {
  const dial = dialCodeForParish(e.parish);
  const abroad = !!abroadPayment.trim() && !!dial && dial !== '+243';
  return [
    `Paix à vous ${e.singerName}.`,
    `*La Belle Voix KCC · ${g.label}*${others.length ? ` : vous êtes face à ${others.join(', ')}.` : ''}`,
    '',
    'Enregistrez votre voix directement sur le site avec votre lien personnel (ne le donnez à personne) :',
    e.recordToken ? singerUrl(g.id, e.recordToken) : '',
    '',
    `2 minutes au plus, sans musique, dans les ${RECORD_HOURS} heures. Sinon, vous perdez le duel par forfait. Personne ne peut écouter votre voix avant que les 2 chanteurs aient enregistré ; le vote s’ouvre alors tout seul.`,
    ...(REGISTRATION.matchFee ? ['', abroad ? `Participation : ${REGISTRATION.matchFee} pour ce duel. Paiement : ${abroadPayment.trim()}` : `Participation : ${REGISTRATION.matchFee} pour ce duel, par ${REGISTRATION.payment.map((m) => `${m.method} au ${m.number} (${m.name})`).join(' ou ')}.`] : []),
  ].join('\n');
}

export interface SingerView { label: string; singerName: string; parish: string; recorded: boolean; voteHours: number; others: { singerName: string; parish: string; recorded: boolean }[] }

export async function getSinger(id: string, token: string): Promise<SingerView | null> {
  if (id === EXAMPLE_GROUP_ID) {
    const done = readLocal(EXAMPLE_SINGER_KEY, false);
    return { label: 'Groupe A · Duel 1', singerName: EXAMPLE_SINGERS[0].singerName, parish: EXAMPLE_SINGERS[0].parish, recorded: done, voteHours: 24, others: [{ singerName: EXAMPLE_SINGERS[1].singerName, parish: EXAMPLE_SINGERS[1].parish, recorded: false }] };
  }
  if (!/^[a-z0-9]{8}$/.test(id) || !/^[a-z0-9]{16}$/.test(token)) return null;
  const { data, error } = await db().rpc('voice_singer', { p_group: id, p_token: token });
  if (error) throw error;
  if (!data) return null;
  const r = data as { label: string; singer_name: string; parish: string; recorded: boolean; vote_hours: number; others: { singer_name: string; parish: string; recorded: boolean }[] | null };
  return { label: r.label, singerName: r.singer_name, parish: r.parish, recorded: r.recorded, voteHours: r.vote_hours, others: (r.others ?? []).map((o) => ({ singerName: o.singer_name, parish: o.parish, recorded: o.recorded })) };
}

export type SubmitResult = 'ok' | 'already' | 'missing' | 'invalid' | 'late';

/** Envoie la voix d'un chanteur (une seule fois). */
export async function submitVoice(id: string, token: string, audio: Blob): Promise<SubmitResult> {
  if (id === EXAMPLE_GROUP_ID) { try { localStorage.setItem(EXAMPLE_SINGER_KEY, 'true'); } catch { /* rien */ } return 'ok'; }
  const kind = audioKind(audio);
  if (!kind) throw new Error('format');
  const path = `${id}/${token}-${randomCode(6)}.${kind.ext}`;
  const { error } = await db().storage.from(PRIVATE_BUCKET).upload(path, audio, { contentType: kind.type, upsert: false });
  if (error) throw error;
  const { data, error: e2 } = await db().rpc('voice_submit', { p_group: id, p_token: token, p_path: path });
  if (e2) throw e2;
  return String(data) as SubmitResult;
}

export interface AdminGroup { id: string; label: string; pool: string; opensAt: string; closesAt: string; voteHours: number; recordUntil: string; entries: { slot: number; singerName: string; parish: string; song: string; audioPath: string | null; recordToken: string | null }[] }

export async function listGroupsAdmin(): Promise<AdminGroup[]> {
  const { data, error } = await db().from('voice_groups').select('id,label,pool,opens_at,closes_at,vote_hours,created_at,voice_entries(slot,singer_name,parish,song,audio_path,record_token)').order('opens_at', { ascending: false }).limit(300);
  if (error) throw error;
  type R = { id: string; label: string; pool?: string; opens_at: string; closes_at: string; vote_hours?: number; created_at: string; voice_entries: { slot: number; singer_name: string; parish: string; song: string; audio_path: string | null; record_token?: string | null }[] };
  return ((data ?? []) as R[]).map((g) => ({
    id: g.id, label: g.label, pool: g.pool ?? '', opensAt: g.opens_at, closesAt: g.closes_at, voteHours: g.vote_hours ?? 24, recordUntil: new Date(new Date(g.created_at).getTime() + RECORD_HOURS * 3600_000).toISOString(),
    entries: [...g.voice_entries].sort((a, b) => a.slot - b.slot).map((e) => ({ slot: e.slot, singerName: e.singer_name, parish: e.parish, song: e.song, audioPath: e.audio_path, recordToken: e.record_token ?? null })),
  }));
}

/** Administration : ajouter le vocal d'un chanteur qui n'a pas enregistré (ouvre le vote si c'était le dernier). */
export async function addVoiceAdmin(g: AdminGroup, slot: number, audio: Blob & { name?: string }) {
  const kind = audioKind(audio);
  if (!kind) throw new Error('Format audio non pris en charge.');
  const path = `${g.id}/${randomCode(16)}-${randomCode(6)}.${kind.ext}`;
  const { error } = await db().storage.from(PRIVATE_BUCKET).upload(path, audio, { contentType: kind.type, upsert: false });
  if (error) throw new Error(`Envoi du vocal impossible : ${error.message}`);
  const { error: e2 } = await db().from('voice_entries').update({ audio_path: PRIVATE_PREFIX + path }).eq('group_id', g.id).eq('slot', slot);
  if (e2) throw e2;
  if (g.entries.every((e) => e.slot === slot || e.audioPath)) {
    const now = new Date();
    const { error: e3 } = await db().from('voice_groups').update({ opens_at: now.toISOString(), closes_at: new Date(now.getTime() + g.voteHours * 3600_000).toISOString() }).eq('id', g.id);
    if (e3) throw e3;
  }
}

export async function deleteGroup(g: AdminGroup) {
  const old = g.entries.map((e) => e.audioPath).filter((p): p is string => !!p && !p.startsWith(PRIVATE_PREFIX));
  if (old.length) await db().storage.from(BUCKET).remove(old);
  // Toutes les voix du duel (même les essais non validés).
  const { data: files } = await db().storage.from(PRIVATE_BUCKET).list(g.id, { limit: 100 });
  if (files?.length) await db().storage.from(PRIVATE_BUCKET).remove(files.map((f) => `${g.id}/${f.name}`));
  const { error } = await db().from('voice_groups').delete().eq('id', g.id);
  if (error) throw error;
}

export async function closeGroupNow(id: string) {
  const { error } = await db().from('voice_groups').update({ closes_at: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
}

export interface AdminVote extends VoiceVote { id: string }
export async function listVotesAdmin(id: string): Promise<AdminVote[]> {
  const { data, error } = await db().from('voice_votes').select('id,slot,voter_name,voter_parish,created_at').eq('group_id', id).order('created_at');
  if (error) throw error;
  return ((data ?? []) as { id: string; slot: number; voter_name: string; voter_parish: string; created_at: string }[])
    .map((v) => ({ id: v.id, slot: v.slot, voterName: v.voter_name, voterParish: v.voter_parish, createdAt: v.created_at }));
}
export async function deleteVote(voteId: string) {
  const { error } = await db().from('voice_votes').delete().eq('id', voteId);
  if (error) throw error;
}

const fmtKin = (iso: string) => new Date(iso).toLocaleString('fr-FR', { timeZone: 'Africa/Kinshasa', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

/** Message WhatsApp pour partager un duel ou un groupe. */
export function groupShareMessage(g: { id: string; label: string; closesAt: string; singers: { singerName: string; parish: string }[] }): string {
  const short = (p: string) => p.replace(/^(Paroisse|Section autonome)\s+(de\s+|du\s+|des\s+|d[’']\s*)?/i, '').replace(/\s*\(.*\)$/, '');
  return [
    `*La Belle Voix KCC · ${g.label}*`,
    g.singers.map((x) => `${x.singerName} (${short(x.parish)})`).join(g.singers.length === 2 ? ' contre ' : ', '),
    '',
    'Écoutez, puis votez avec votre nom et votre paroisse :',
    groupUrl(g.id),
    '',
    `Vote ouvert jusqu’au ${fmtKin(g.closesAt)} (heure de Kinshasa). Un vote par personne, le nom de chaque votant est affiché.`,
  ].join('\n');
}

/* ------------------------------------------------------------------ */
/* Inscriptions des artistes */

/** Réglages de l'inscription, faciles à changer. */
export const REGISTRATION = {
  /** Prix de l'inscription ; vide = gratuite. */
  fee: '',
  /** Participation de chaque chanteur à chaque duel ; vide = aucune. */
  matchFee: '2 $',
  /** Moyens de paiement de la participation (ajouter une ligne pour l'étranger). */
  payment: [
    { method: 'Orange Money (RDC)', number: '+243840238592', name: 'Reagan MBUMBA' },
  ] as { method: string; number: string; name: string }[],
  /** Date limite affichée. */
  deadline: { fr: 'mercredi 6 janvier 2027', en: 'Wednesday 6 January 2027', pt: 'quarta-feira, 6 de janeiro de 2027' },
  /** Numéro pour les questions et la preuve de paiement. */
  contact: '+243840238592',
};

/* Réglages privés (table contest_private, lisible par l'administration seulement). */
export async function getPrivateSetting(key: string): Promise<string> {
  const { data, error } = await supabase!.from('contest_private').select('value').eq('key', key).maybeSingle();
  if (error) throw error;
  return (data as { value: string } | null)?.value ?? '';
}
export async function setPrivateSetting(key: string, value: string) {
  const { error } = await supabase!.from('contest_private').upsert({ key, value });
  if (error) throw error;
}


/* ------------------------------------------------------------------ */
/* Concours automatique : tirage le 9/01, duels créés à leur jour,     */
/* qualifiés envoyés aux tours suivants (fonction voice_auto_tick).    */
/* ------------------------------------------------------------------ */
const LABEL_WORDS: [string, string, string][] = [
  ['Match pour la 3e place', 'Third-place match', 'Jogo do 3.º lugar'],
  ['Trente-deuxième de finale', 'Round of 64', 'Trinta-e-dois-avos de final'],
  ['Seizième de finale', 'Round of 32', 'Dezasseis-avos de final'],
  ['Huitième de finale', 'Round of 16', 'Oitavos de final'],
  ['Quart de finale', 'Quarter-final', 'Quartos de final'],
  ['Demi-finale', 'Semi-final', 'Meia-final'],
  ['Finale', 'Final', 'Final'],
  ['Journée', 'Matchday', 'Jornada'],
  ['Groupe', 'Group', 'Grupo'],
];
/** Nom d'un duel ou d'un groupe dans la langue du site (« Groupe A · Journée 2 » → « Group A · Matchday 2 »). */
export function duelLabel(label: string, locale: string): string {
  if (locale !== 'en' && locale !== 'pt') return label;
  const i = locale === 'en' ? 1 : 2;
  return LABEL_WORDS.reduce((s, w) => s.split(w[0]).join(w[i]), label);
}

/** Fait avancer le concours (sans effet avant le 9 janvier ; sans danger si appelé souvent). */
export async function autoTick(): Promise<void> {
  if (!supabase) return;
  await supabase.rpc('voice_auto_tick').then(() => undefined, () => undefined);
}

export function myUrl(key: string): string {
  return `${PUBLIC_SITE_URL}/concours/moi/${key}`;
}

export interface MyDuel { id: string; label: string; opensAt: string; closesAt: string; recordUntil: string; recorded: boolean; opponent: { singerName: string; parish: string; recorded: boolean } | null }
export interface MySpace { singerName: string; parish: string; pool: string; group: { singerName: string; parish: string }[]; duels: MyDuel[] }

export async function getMySpace(key: string): Promise<MySpace | null> {
  if (!/^[a-z0-9]{16}$/.test(key)) return null;
  const { data, error } = await db().rpc('voice_my_duels', { p_key: key });
  if (error) throw error;
  if (!data) return null;
  type R = { singer_name: string; parish: string; pool: string; group: { singer_name: string; parish: string }[] | null; duels: { id: string; label: string; opens_at: string; closes_at: string; record_until: string; recorded: boolean; opponent: { singer_name: string; parish: string; recorded: boolean } | null }[] };
  const r = data as R;
  return {
    singerName: r.singer_name, parish: r.parish, pool: r.pool,
    group: (r.group ?? []).map((g) => ({ singerName: g.singer_name, parish: g.parish })),
    duels: r.duels.map((d) => ({ id: d.id, label: d.label, opensAt: d.opens_at, closesAt: d.closes_at, recordUntil: d.record_until, recorded: d.recorded,
      opponent: d.opponent ? { singerName: d.opponent.singer_name, parish: d.opponent.parish, recorded: d.opponent.recorded } : null })),
  };
}

export interface DrawRow { regId: string; pool: string; pos: number; singerName: string; parish: string; singerKey: string; whatsapp: string; paid: boolean; createdAt: string }

/** Administration : le tirage, avec le WhatsApp de chaque chanteur. */
export async function listDraw(): Promise<DrawRow[]> {
  const { data, error } = await db().from('contest_draw').select('reg_id, pool, pos, singer_name, parish, singer_key').order('pool').order('pos');
  if (error) throw error;
  const regs = await listRegistrations().catch(() => [] as ArtistRegistration[]);
  type R = { reg_id: string; pool: string; pos: number; singer_name: string; parish: string; singer_key: string };
  return ((data ?? []) as R[]).map((r) => {
    const reg = regs.find((x) => x.id === r.reg_id);
    return { regId: r.reg_id, pool: r.pool, pos: r.pos, singerName: r.singer_name, parish: r.parish, singerKey: r.singer_key, whatsapp: reg?.whatsapp ?? '', paid: !!reg?.paid, createdAt: reg?.createdAt ?? '' };
  });
}

/** Message à envoyer une seule fois à chaque chanteur après le tirage. */
export function drawMessage(d: DrawRow, abroadPayment = ''): string {
  const dial = dialCodeForParish(d.parish);
  const abroad = !!abroadPayment.trim() && !!dial && dial !== '+243';
  const pay = abroad ? abroadPayment.trim() : REGISTRATION.payment.map((m) => `${m.method} au ${m.number} (${m.name})`).join(' ou ');
  return [
    'Paix à vous !',
    '',
    `*La Belle Voix KCC* : ${d.singerName}, vous êtes dans le *${d.pool}*.`,
    '',
    'Voici votre lien personnel pour tout le concours. Ouvrez-le chaque jour : chaque nouveau duel y apparaît tout seul, avec le bouton pour enregistrer votre voix.',
    `${myUrl(d.singerKey)}?lang=fr`,
    '',
    `Vous avez ${RECORD_HOURS} heures pour enregistrer chaque duel (2 minutes au plus, sans musique). Sinon, vous perdez le duel par forfait.`,
    ...(REGISTRATION.matchFee ? ['', `Participation : ${REGISTRATION.matchFee} par duel, par ${pay}`] : []),
    '',
    'Ne partagez pas ce lien : il est à vous seul.',
  ].join('\n');
}

export async function getAutoOn(): Promise<boolean> {
  return (await getPrivateSetting('auto').catch(() => '')) !== 'off';
}
export async function setAutoOn(on: boolean) {
  await setPrivateSetting('auto', on ? 'on' : 'off');
  if (on) await autoTick();
}

/** Les groupes déjà formés (noms et paroisses, publics). */
export async function listDrawPublic(): Promise<{ pool: string; singers: { singerName: string; parish: string }[] }[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.rpc('voice_draw_public');
  if (error || !Array.isArray(data)) return [];
  return (data as { pool: string; singers: { singer_name: string; parish: string }[] }[]).map((p) => ({ pool: p.pool, singers: p.singers.map((s) => ({ singerName: s.singer_name, parish: s.parish })) }));
}

export type RegisterResult = 'ok' | 'already' | 'invalid' | 'whatsapp' | 'parish' | 'photo' | 'busy';

export const PHOTO_BUCKET = 'belle-voix-photos';
/** Adresse publique de la photo d'un chanteur ('' s'il n'en a pas). */
export const singerPhotoUrl = (path: string) => (path ? db().storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl : '');

export async function registerArtistKey(r: { name: string; whatsapp: string; parish: string; song: string; photo?: Blob | null }): Promise<{ result: RegisterResult; key: string | null }> {
  const v = await registerArtist(r);
  const m = /^ok:([a-z0-9]{16})$/.exec(v);
  return m ? { result: 'ok', key: m[1] } : { result: v as RegisterResult, key: null };
}

export async function registerArtist(r: { name: string; whatsapp: string; parish: string; song: string; photo?: Blob | null }): Promise<string> {
  const base = { p_name: r.name.trim(), p_whatsapp: r.whatsapp, p_parish: r.parish, p_song: r.song.trim() };
  if (r.photo) {
    const path = `${randomCode(16)}.jpg`;
    const up = await db().storage.from(PHOTO_BUCKET).upload(path, r.photo, { contentType: 'image/jpeg', upsert: false });
    if (!up.error) {
      const { data, error } = await db().rpc('register_artist', { ...base, p_photo: path });
      if (!error) return String(data);
      // Ancienne base (SQL de la photo pas encore collé) : on inscrit sans la photo.
      if (error.code !== 'PGRST202') throw error;
    }
  }
  const { data, error } = await db().rpc('register_artist', base);
  if (error) throw error;
  return String(data);
}

export interface ArtistRegistration { id: string; artistName: string; whatsapp: string; parish: string; song: string; photoUrl: string; paid: boolean; adminNote: string; createdAt: string }

export async function listRegistrations(): Promise<ArtistRegistration[]> {
  const { data, error } = await db().from('artist_registrations').select('*').order('created_at', { ascending: false }).limit(1000);
  if (error) throw error;
  return ((data ?? []) as { id: string; artist_name: string; whatsapp: string; parish: string; song: string; photo_path?: string; paid: boolean; admin_note: string; created_at: string }[])
    .map((r) => ({ id: r.id, artistName: r.artist_name, whatsapp: r.whatsapp, parish: r.parish, song: r.song, photoUrl: singerPhotoUrl(r.photo_path ?? ''), paid: r.paid, adminNote: r.admin_note, createdAt: r.created_at }));
}
export async function setRegistrationPaid(id: string, paid: boolean) {
  const { error } = await db().from('artist_registrations').update({ paid }).eq('id', id);
  if (error) throw error;
}
export async function deleteRegistration(id: string) {
  const { error } = await db().from('artist_registrations').delete().eq('id', id);
  if (error) throw error;
}
